// supabase.from(...) / supabase.rpc(...) 요청을 SQL로 바꾼다. (실제 Supabase에서는 PostgREST가 하는 일)
// 자주 쓰는 기능만 지원하고, 지원하지 않는 요청은 조용히 넘기지 않고 에러로 알려준다.

export class HttpError extends Error {
  constructor(status, code, message, headers = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.headers = headers;
  }
}

const unsupported = (what) =>
  new HttpError(400, "LOCAL_UNSUPPORTED", `로컬 서버가 지원하지 않는 요청입니다: ${what}`);

// SQL에 이름(테이블, 컬럼)과 값을 안전하게 넣기 위한 따옴표 처리
export const ident = (name) => `"${String(name).replaceAll('"', '""')}"`;
export const literal = (value) => {
  if (value === null || value === undefined) return "null";
  const text = typeof value === "object" ? JSON.stringify(value) : String(value);
  return `'${text.replaceAll("'", "''")}'`;
};

// 괄호와 따옴표 안의 쉼표는 무시하고 나눈다. "id, profiles(a,b)" → ["id", "profiles(a,b)"]
function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let quoted = false;
  let current = "";
  for (const char of text) {
    if (char === '"') quoted = !quoted;
    if (!quoted && char === "(") depth++;
    if (!quoted && char === ")") depth--;
    if (!quoted && char === "," && depth === 0) {
      parts.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  if (current) parts.push(current);
  return parts.map((part) => part.trim());
}

const OPERATORS = {
  eq: "=",
  neq: "<>",
  gt: ">",
  gte: ">=",
  lt: "<",
  lte: "<=",
  like: "like",
  ilike: "ilike",
};

// "eq.123" → "column" = '123'
function filterToSql(column, expression) {
  const negated = expression.startsWith("not.");
  const rest = negated ? expression.slice(4) : expression;
  const dot = rest.indexOf(".");
  const operator = rest.slice(0, dot);
  const value = rest.slice(dot + 1);
  let sql;

  if (operator === "is" && /^(null|true|false)$/.test(value)) {
    sql = `${column} is ${value}`;
  } else if (operator === "in" && value.startsWith("(") && value.endsWith(")")) {
    const values = splitTopLevel(value.slice(1, -1)).map((item) =>
      literal(item.startsWith('"') ? item.slice(1, -1).replace(/\\(.)/g, "$1") : item)
    );
    sql = values.length ? `${column} in (${values.join(", ")})` : "false";
  } else if (Object.hasOwn(OPERATORS, operator)) {
    const text = operator.endsWith("like") ? value.replaceAll("*", "%") : value;
    sql = `${column} ${OPERATORS[operator]} ${literal(text)}`;
  } else {
    throw unsupported(`${column} 필터 "${expression}"`);
  }
  return negated ? `not (${sql})` : sql;
}

const RESERVED = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);

function whereSql(params, alias) {
  const conditions = [];
  for (const [key, value] of params) {
    if (RESERVED.has(key)) continue;
    if (key === "or" || key === "and" || key.includes(".")) throw unsupported(`필터 "${key}"`);
    conditions.push(filterToSql(`${alias}.${ident(key)}`, value));
  }
  return conditions.length ? ` where ${conditions.join(" and ")}` : "";
}

function orderSql(params, alias) {
  const order = params.get("order");
  if (!order) return "";
  const items = order.split(",").map((item) => {
    const [column, ...options] = item.split(".");
    let sql = `${alias}.${ident(column)}`;
    if (options.includes("desc")) sql += " desc";
    if (options.includes("nullsfirst")) sql += " nulls first";
    if (options.includes("nullslast")) sql += " nulls last";
    return sql;
  });
  return ` order by ${items.join(", ")}`;
}

function rangeSql(params) {
  let sql = "";
  for (const key of ["limit", "offset"]) {
    const value = params.get(key);
    if (value === null) continue;
    if (!/^\d+$/.test(value)) throw new HttpError(400, "PGRST100", `잘못된 ${key} 값입니다.`);
    sql += ` ${key} ${value}`;
  }
  return sql;
}

// 두 테이블을 잇는 외래 키 찾기
async function findRelation(db, table, target, hint) {
  const { rows } = await db.query(
    `select c.conname as name,
            c.conrelid = to_regclass($1) and c.confrelid = to_regclass($2) as to_one,
            (select array_agg(a.attname::text order by k.n)
               from unnest(c.conkey) with ordinality k(num, n)
               join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.num) as from_columns,
            (select array_agg(a.attname::text order by k.n)
               from unnest(c.confkey) with ordinality k(num, n)
               join pg_attribute a on a.attrelid = c.confrelid and a.attnum = k.num) as to_columns
       from pg_constraint c
      where c.contype = 'f'
        and ((c.conrelid = to_regclass($1) and c.confrelid = to_regclass($2))
          or (c.conrelid = to_regclass($2) and c.confrelid = to_regclass($1)))`,
    [`public.${ident(table)}`, `public.${ident(target)}`]
  );
  const matches = hint
    ? rows.filter((row) => row.name === hint || row.from_columns.includes(hint))
    : rows;
  if (matches.length === 0) {
    throw new HttpError(400, "PGRST200", `${table}와 ${target}를 잇는 외래 키를 찾지 못했습니다.`);
  }
  if (matches.length > 1) {
    throw new HttpError(300, "PGRST201", `${table}와 ${target}를 잇는 외래 키가 여러 개입니다. 외래 키 이름을 적어 주세요.`);
  }
  return matches[0];
}

// "id, profiles!외래키(username)" → SELECT 목록. 괄호가 있으면 연결된 테이블을 JSON으로 붙인다.
async function selectSql(db, table, alias, select, depth = 0) {
  const columns = [];
  for (const item of splitTopLevel(select || "*")) {
    if (item === "*") {
      columns.push(`${alias}.*`);
      continue;
    }

    const embed = item.match(/^(?:(\w+):)?(\w+)(?:!(\w+))?(?:!(\w+))?\((.*)\)$/s);
    if (embed) {
      const [, name, target, first, second, inner] = embed;
      const hints = [first, second].filter((hint) => hint && hint !== "left");
      if (hints.includes("inner")) throw unsupported("!inner 조인");
      const relation = await findRelation(db, table, target, hints[0]);
      const child = `t${depth + 1}`;
      const list = await selectSql(db, target, child, inner, depth + 1);
      const [mine, theirs] = relation.to_one
        ? [relation.from_columns, relation.to_columns]
        : [relation.to_columns, relation.from_columns];
      const join = mine
        .map((column, i) => `${child}.${ident(theirs[i])} = ${alias}.${ident(column)}`)
        .join(" and ");
      const rows = `(select ${list} from public.${ident(target)} ${child} where ${join}) r`;
      columns.push(
        relation.to_one
          ? `(select row_to_json(r) from ${rows}) as ${ident(name ?? target)}`
          : `(select coalesce(json_agg(r), '[]') from ${rows}) as ${ident(name ?? target)}`
      );
      continue;
    }

    const column = item.match(/^(?:(\w+):)?(\w+)$/);
    if (!column) throw unsupported(`select "${item}"`);
    columns.push(`${alias}.${ident(column[2])} as ${ident(column[1] ?? column[2])}`);
  }
  return columns.join(", ");
}

const toJson = (sql) => `select coalesce(json_agg(q), '[]')::text as body from (${sql}) q`;

function insertSql(name, params, body, prefer) {
  const rows = Array.isArray(body) ? body : [body];
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row ?? {})))];
  const target = `public.${ident(name)}`;
  if (columns.length === 0) return `insert into ${target} default values`;

  const list = columns.map(ident).join(", ");
  let sql = `insert into ${target} (${list}) select ${list} from json_populate_recordset(null::${target}, ${literal(rows)}::json)`;

  const conflict = params.get("on_conflict");
  const conflictTarget = conflict ? ` (${conflict.split(",").map(ident).join(", ")})` : "";
  if (prefer.includes("resolution=ignore-duplicates")) {
    sql += ` on conflict${conflictTarget} do nothing`;
  } else if (prefer.includes("resolution=merge-duplicates")) {
    if (!conflict) throw unsupported("onConflict를 적지 않은 upsert");
    const updates = columns.map((column) => `${ident(column)} = excluded.${ident(column)}`);
    sql += ` on conflict${conflictTarget} do update set ${updates.join(", ")}`;
  }
  return sql;
}

function updateSql(name, params, body) {
  const columns = Object.keys(body ?? {});
  if (columns.length === 0) throw new HttpError(400, "PGRST100", "수정할 값이 없습니다.");
  const target = `public.${ident(name)}`;
  const updates = columns.map((column) => `${ident(column)} = v.${ident(column)}`);
  return `update ${target} t0 set ${updates.join(", ")} from json_populate_record(null::${target}, ${literal(body)}::json) v${whereSql(params, "t0")}`;
}

// 요청 하나를 처리해 { status, body, headers }를 돌려준다. runAs(fn)은 요청한 사람의 권한으로 SQL을 실행한다.
export async function handleRest({ db, runAs, method, path, params, body, headers }) {
  const prefer = headers.prefer ?? "";

  if (path.startsWith("rpc/")) {
    if (method !== "POST") throw unsupported(`rpc ${method}`);
    const name = path.slice(4);
    const { rows } = await db.query(
      "select bool_or(proretset) as is_set from pg_proc where pronamespace = 'public'::regnamespace and proname = $1",
      [name]
    );
    if (rows[0].is_set === null) {
      throw new HttpError(404, "PGRST202", `함수 public.${name}을 찾지 못했습니다.`);
    }
    const args = Object.entries(body ?? {})
      .map(([key, value]) => `${ident(key)} => ${literal(value)}`)
      .join(", ");
    const call = `public.${ident(name)}(${args})`;
    const sql = rows[0].is_set
      ? toJson(`select * from ${call}`)
      : `select to_json(${call})::text as body`;
    const result = await runAs((tx) => tx.query(sql));
    return { status: 200, body: result.rows[0].body ?? "null" };
  }

  const exists = await db.query("select to_regclass($1) is not null as ok", [`public.${ident(path)}`]);
  if (!exists.rows[0].ok) {
    throw new HttpError(404, "PGRST205", `테이블 public.${path}을 찾지 못했습니다.`);
  }

  const table = `public.${ident(path)}`;
  const reading = method === "GET" || method === "HEAD";
  let write;
  if (method === "POST") write = insertSql(path, params, body, prefer);
  else if (method === "PATCH") write = updateSql(path, params, body);
  else if (method === "DELETE") write = `delete from ${table} t0${whereSql(params, "t0")}`;
  else if (!reading) throw unsupported(method);

  // .select()를 붙이지 않은 쓰기는 결과를 돌려주지 않는다. (조회 권한도 필요 없다)
  if (write && !prefer.includes("return=representation")) {
    await runAs((tx) => tx.query(write));
    return { status: method === "POST" ? 201 : 204, body: null };
  }

  const list = await selectSql(db, path, "t0", params.get("select"));
  const responseHeaders = {};
  let json;
  if (reading) {
    const where = whereSql(params, "t0");
    json = await runAs(async (tx) => {
      const result = await tx.query(
        toJson(`select ${list} from ${table} t0${where}${orderSql(params, "t0")}${rangeSql(params)}`)
      );
      if (prefer.includes("count=")) {
        const count = await tx.query(`select count(*)::int as total from ${table} t0${where}`);
        responseHeaders["content-range"] = `*/${count.rows[0].total}`;
      }
      return result.rows[0].body;
    });
  } else {
    // PATCH는 v의 컬럼까지 섞이지 않게 고친 테이블의 컬럼만 돌려받는다.
    const returning = method === "POST" ? "*" : "t0.*";
    const result = await runAs((tx) =>
      tx.query(
        `with t0 as (${write} returning ${returning}) select coalesce(json_agg(q), '[]')::text as body from (select ${list} from t0) q`
      )
    );
    json = result.rows[0].body;
  }

  // .single(): 결과가 정확히 한 줄이어야 한다.
  if (headers.accept?.includes("vnd.pgrst.object")) {
    const rows = JSON.parse(json);
    if (rows.length !== 1) {
      const error = new HttpError(406, "PGRST116", "Cannot coerce the result to a single JSON object");
      error.details = `The result contains ${rows.length} rows`;
      throw error;
    }
    json = JSON.stringify(rows[0]);
  }

  return {
    status: method === "POST" ? 201 : 200,
    body: method === "HEAD" ? null : json,
    headers: responseHeaders,
  };
}
