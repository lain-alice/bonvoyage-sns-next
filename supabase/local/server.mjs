// 인터넷의 Supabase 대신 쓰는 개발용 로컬 서버. 배포에는 쓰지 않는다.
//
//   /auth/v1      회원가입, 로그인, 로그아웃
//   /rest/v1      테이블 조회/작성/수정/삭제 (rest.mjs)
//   /storage/v1   사진 업로드/삭제/보기
//   /realtime/v1  변경 알림 (WebSocket)
//
// DB는 PGlite(Node.js 안에서 도는 실제 Postgres)라서 ../schema.sql의 RLS, 트리거, 제약이 그대로 적용된다.

import { createServer } from "node:http";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { WebSocketServer } from "ws";
import { handleRest, HttpError, ident, literal } from "./rest.mjs";

const HOST = "127.0.0.1"; // 이 컴퓨터에서만 접속할 수 있다.
const TOKEN_SECONDS = 3600;
const MAX_BODY = 10 * 1024 * 1024;
const PASSWORD_MIN = 8; // lib/schemas.ts, Supabase 대시보드 설정과 같게 유지
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export async function startLocalSupabase({ port, dataDir, publishableKey }) {
  let markReady;
  const ready = new Promise((resolve) => (markReady = resolve));
  let db;
  let secret;

  // ---------- 토큰(JWT)과 권한 ----------
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const sign = (text) => createHmac("sha256", secret).update(text).digest("base64url");

  function createToken(claims) {
    const text = `${encode({ alg: "HS256", typ: "JWT" })}.${encode(claims)}`;
    return `${text}.${sign(text)}`;
  }

  // 로그인 토큰이면 내용을, 로그인 전이면 null을 돌려준다.
  function readToken(token) {
    if (!token || token === publishableKey) return null;
    const [header, payload, signature] = token.split(".");
    const expected = Buffer.from(sign(`${header}.${payload}`));
    const actual = Buffer.from(signature ?? "");
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      throw new HttpError(401, "bad_jwt", "토큰이 올바르지 않습니다. 로그아웃한 뒤 다시 로그인해 주세요.");
    }
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (claims.exp * 1000 < Date.now()) throw new HttpError(401, "bad_jwt", "JWT expired");
    return claims;
  }

  const requestClaims = (req) => readToken(req.headers.authorization?.replace(/^Bearer /i, ""));

  // 요청한 사람의 역할로 바꿔서 실행한다. 그래야 RLS 정책이 적용된다.
  const runAs = (claims, fn) =>
    db.transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claims', $1, true)", [
        claims ? JSON.stringify(claims) : "",
      ]);
      await tx.exec(`set local role ${claims ? "authenticated" : "anon"}`);
      return fn(tx);
    });

  // ---------- 회원가입, 로그인 ----------
  const hashPassword = (password, salt = randomBytes(16).toString("hex")) =>
    `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
  const checkPassword = (password, stored) =>
    timingSafeEqual(Buffer.from(hashPassword(password, stored.split(":")[0])), Buffer.from(stored));

  const publicUser = (user) => ({
    id: user.id,
    aud: "authenticated",
    role: "authenticated",
    email: user.email,
    email_confirmed_at: user.created_at,
    last_sign_in_at: user.last_sign_in_at,
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: user.raw_user_meta_data,
    identities: [],
    created_at: user.created_at,
    updated_at: user.created_at,
  });

  function sessionResponse(user, session) {
    const expiresAt = Math.floor(Date.now() / 1000) + TOKEN_SECONDS;
    return {
      access_token: createToken({
        sub: user.id,
        aud: "authenticated",
        role: "authenticated",
        email: user.email,
        session_id: session.id,
        exp: expiresAt,
      }),
      token_type: "bearer",
      expires_in: TOKEN_SECONDS,
      expires_at: expiresAt,
      refresh_token: session.refresh_token,
      user: publicUser(user),
    };
  }

  async function createSession(user) {
    const { rows } = await db.query(
      "insert into auth.sessions (user_id, refresh_token) values ($1, $2) returning *",
      [user.id, randomBytes(24).toString("base64url")]
    );
    await db.query("update auth.users set last_sign_in_at = now() where id = $1", [user.id]);
    return sessionResponse(user, rows[0]);
  }

  async function handleAuth(req, route, params, body) {
    if (route === "POST signup") {
      const email = String(body?.email ?? "").trim().toLowerCase();
      const password = String(body?.password ?? "");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new HttpError(400, "validation_failed", "Unable to validate email address: invalid format");
      }
      if (password.length < PASSWORD_MIN) {
        throw new HttpError(422, "weak_password", `Password should be at least ${PASSWORD_MIN} characters.`);
      }
      if (Buffer.byteLength(password) > 72) {
        throw new HttpError(400, "validation_failed", "Password cannot be longer than 72 characters");
      }
      const found = await db.query("select 1 from auth.users where email = $1", [email]);
      if (found.rows.length) throw new HttpError(422, "user_already_exists", "User already registered");

      let user;
      try {
        const { rows } = await db.query(
          "insert into auth.users (email, encrypted_password, raw_user_meta_data) values ($1, $2, $3) returning *",
          [email, hashPassword(password), body.data ?? {}]
        );
        user = rows[0];
      } catch (error) {
        // 프로필을 만드는 트리거가 실패한 경우 (닉네임 형식이나 중복 등)
        console.error("[local] 회원가입 실패:", error.message);
        throw new HttpError(500, "unexpected_failure", "Database error saving new user");
      }
      return { status: 200, body: await createSession(user) };
    }

    if (route === "POST token" && params.get("grant_type") === "password") {
      const { rows } = await db.query("select * from auth.users where email = $1", [
        String(body?.email ?? "").trim().toLowerCase(),
      ]);
      if (!rows[0] || !checkPassword(String(body?.password ?? ""), rows[0].encrypted_password)) {
        throw new HttpError(400, "invalid_credentials", "Invalid login credentials");
      }
      return { status: 200, body: await createSession(rows[0]) };
    }

    if (route === "POST token" && params.get("grant_type") === "refresh_token") {
      // 실제 Supabase는 갱신할 때마다 refresh token을 바꾸지만, 여기서는 로그아웃할 때까지 그대로 쓴다.
      const { rows: sessions } = await db.query("select * from auth.sessions where refresh_token = $1", [
        String(body?.refresh_token ?? ""),
      ]);
      if (!sessions[0]) {
        throw new HttpError(400, "refresh_token_not_found", "Invalid Refresh Token: Refresh Token Not Found");
      }
      const { rows } = await db.query("select * from auth.users where id = $1", [sessions[0].user_id]);
      return { status: 200, body: sessionResponse(rows[0], sessions[0]) };
    }

    if (route === "GET user" || route === "POST logout") {
      const claims = requestClaims(req);
      if (!claims) throw new HttpError(401, "no_authorization", "This endpoint requires a valid Bearer token");

      if (route === "POST logout") {
        const scope = params.get("scope") ?? "global";
        const condition = { global: "", local: " and id = $2", others: " and id <> $2" }[scope];
        if (condition === undefined) throw new HttpError(400, "validation_failed", "잘못된 scope입니다.");
        await db.query(
          `delete from auth.sessions where user_id = $1${condition}`,
          condition ? [claims.sub, claims.session_id] : [claims.sub]
        );
        return { status: 204, body: null };
      }

      const { rows } = await db.query("select * from auth.users where id = $1", [claims.sub]);
      if (!rows[0]) throw new HttpError(403, "user_not_found", "User from sub claim in JWT does not exist");
      return { status: 200, body: publicUser(rows[0]) };
    }

    throw new HttpError(501, "not_implemented", `로컬 서버에 없는 인증 기능입니다: ${route}`);
  }

  // ---------- 사진 ----------
  const storageRoot = path.join(dataDir, "storage");

  // 저장 폴더 밖을 가리키는 경로("../")는 거절한다.
  function filePath(bucket, name) {
    const file = path.resolve(storageRoot, bucket, name);
    if (!name || !file.startsWith(path.join(storageRoot, bucket) + path.sep)) {
      throw new HttpError(400, "InvalidKey", "잘못된 파일 경로입니다.");
    }
    return file;
  }

  async function findBucket(id) {
    const { rows } = await db.query("select * from storage.buckets where id = $1", [id]);
    if (!rows[0]) throw new HttpError(404, "NoSuchBucket", "Bucket not found");
    return rows[0];
  }

  async function handleStorage(req, pathname, raw) {
    const publicMatch = pathname.match(/^object\/public\/([^/]+)\/(.+)$/);
    if (publicMatch && (req.method === "GET" || req.method === "HEAD")) {
      const [, bucketId, name] = publicMatch;
      const bucket = await findBucket(bucketId);
      const { rows } = await db.query("select * from storage.objects where bucket_id = $1 and name = $2", [
        bucketId,
        name,
      ]);
      if (!bucket.public || !rows[0]) throw new HttpError(404, "NoSuchKey", "Object not found");
      return {
        status: 200,
        body: await readFile(filePath(bucketId, name)),
        headers: {
          "content-type": rows[0].mime_type,
          "cache-control": rows[0].cache_control,
          // SVG 안의 스크립트가 실행되지 않게 한다.
          "content-security-policy": "default-src 'none'; sandbox",
          "x-content-type-options": "nosniff",
        },
      };
    }

    const claims = requestClaims(req);
    const match = pathname.match(/^object\/([^/]+)(?:\/(.+))?$/);
    if (!match) throw new HttpError(501, "not_implemented", `로컬 서버에 없는 파일 기능입니다: ${pathname}`);
    const [, bucketId, name] = match;
    const bucket = await findBucket(bucketId);

    if (name && (req.method === "POST" || req.method === "PUT")) {
      let file = raw;
      let type = req.headers["content-type"] ?? "application/octet-stream";
      let cacheControl = req.headers["cache-control"] ?? "no-cache";
      if (type.startsWith("multipart/form-data")) {
        const form = await new Response(raw, { headers: { "content-type": type } }).formData();
        const blob = [...form.values()].find((value) => typeof value !== "string");
        if (!blob) throw new HttpError(400, "InvalidRequest", "파일이 없습니다.");
        file = Buffer.from(await blob.arrayBuffer());
        type = blob.type;
        if (/^\d+$/.test(form.get("cacheControl") ?? "")) cacheControl = `max-age=${form.get("cacheControl")}`;
      }

      if (bucket.file_size_limit && file.length > Number(bucket.file_size_limit)) {
        throw new HttpError(413, "EntityTooLarge", "The object exceeded the maximum allowed size");
      }
      const allowed = bucket.allowed_mime_types;
      if (allowed && !allowed.some((rule) => rule === type || (rule.endsWith("/*") && type.startsWith(rule.slice(0, -1))))) {
        throw new HttpError(415, "InvalidMimeType", `mime type ${type} is not supported`);
      }

      const target = filePath(bucketId, name);
      const upsert = req.method === "PUT" || req.headers["x-upsert"] === "true";
      const id = await runAs(claims, async (tx) => {
        const { rows } = await tx.query(
          `insert into storage.objects (bucket_id, name, mime_type, cache_control) values ($1, $2, $3, $4)
           ${upsert ? "on conflict (bucket_id, name) do update set mime_type = excluded.mime_type, cache_control = excluded.cache_control" : ""}
           returning id`,
          [bucketId, name, type, cacheControl]
        );
        // 파일 저장에 실패하면 위의 insert도 취소된다.
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, file);
        return rows[0].id;
      });
      return { status: 200, body: { Id: id, Key: `${bucketId}/${name}` } };
    }

    if (!name && req.method === "DELETE") {
      const names = JSON.parse(raw.toString() || "{}").prefixes ?? [];
      const removed = await runAs(claims, async (tx) => {
        const { rows } = await tx.query(
          "delete from storage.objects where bucket_id = $1 and name = any($2::text[]) returning id, name, bucket_id",
          [bucketId, names]
        );
        return rows;
      });
      for (const row of removed) await rm(filePath(bucketId, row.name), { force: true });
      return { status: 200, body: removed };
    }

    throw new HttpError(501, "not_implemented", `로컬 서버에 없는 파일 기능입니다: ${req.method} ${pathname}`);
  }

  // ---------- 실시간 알림 ----------
  const channels = new Set(); // { socket, topic, joinRef, claims, bindings }
  const tables = new Map(); // 실시간 테이블 이름 → { columns, primaryKey }

  const send = (socket, message) => {
    if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(message));
  };

  // 필터 형식: "user_id=eq.값"
  function matchesFilter(filter, row) {
    if (!filter) return true;
    const [, column, value] = filter.match(/^(\w+)=eq\.(.*)$/s);
    return String(row[column]) === value;
  }

  // RLS로 볼 수 없는 행의 변경은 보내지 않는다.
  async function canSee(claims, tableName, record) {
    const conditions = tables
      .get(tableName)
      .primaryKey.map((column) => `${ident(column)} = ${literal(record[column])}`);
    try {
      const { rows } = await runAs(claims, (tx) =>
        tx.query(`select 1 from public.${ident(tableName)} where ${conditions.join(" and ")}`)
      );
      return rows.length > 0;
    } catch {
      return false;
    }
  }

  // 쓰기 요청이 끝날 때마다 트리거가 적어 둔 변경 내용을 꺼내 보낸다.
  async function publishChanges() {
    const { rows } = await db.query("delete from realtime_local.changes returning *");
    rows.sort((a, b) => Number(a.id) - Number(b.id));
    for (const change of rows) {
      const table = tables.get(change.table_name);
      const row = change.record ?? change.old_record;
      const oldRecord =
        change.old_record && Object.fromEntries(table.primaryKey.map((key) => [key, change.old_record[key]]));
      for (const channel of [...channels]) {
        const ids = channel.bindings
          .filter(
            (binding) =>
              (binding.event === "*" || binding.event === change.type) &&
              (binding.schema === "*" || binding.schema === "public") &&
              (!binding.table || binding.table === "*" || binding.table === change.table_name) &&
              matchesFilter(binding.filter, row)
          )
          .map((binding) => binding.id);
        if (ids.length === 0) continue;
        if (change.record && !(await canSee(channel.claims, change.table_name, change.record))) continue;
        send(channel.socket, [
          null,
          null,
          channel.topic,
          "postgres_changes",
          {
            ids,
            data: {
              schema: "public",
              table: change.table_name,
              type: change.type,
              commit_timestamp: new Date().toISOString(),
              columns: table.columns,
              ...(change.record && { record: change.record }),
              ...(oldRecord && { old_record: oldRecord }),
              errors: null,
            },
          },
        ]);
      }
    }
  }

  const sockets = new WebSocketServer({ noServer: true, maxPayload: 1024 * 1024 });
  let nextBindingId = 1;

  sockets.on("connection", (socket) => {
    const mine = new Map(); // topic → channel

    const leave = (topic) => {
      channels.delete(mine.get(topic));
      mine.delete(topic);
    };

    socket.on("message", async (data, isBinary) => {
      await ready;
      let message;
      try {
        message = isBinary ? null : JSON.parse(data.toString());
      } catch {
        message = null;
      }
      if (!Array.isArray(message)) {
        console.warn("[local] broadcast는 로컬 서버에서 지원하지 않습니다.");
        return;
      }
      const [joinRef, ref, topic, event, payload] = message;
      const reply = (status, response) => send(socket, [joinRef, ref, topic, "phx_reply", { status, response }]);

      try {
        if (event === "phx_join") {
          const bindings = (payload.config?.postgres_changes ?? []).map((binding) => {
            if (binding.filter && !/^\w+=eq\./.test(binding.filter)) {
              throw new Error(`로컬 서버는 실시간 필터 중 eq만 지원합니다: ${binding.filter}`);
            }
            return { ...binding, id: nextBindingId++ };
          });
          leave(topic);
          const channel = { socket, topic, joinRef, claims: readToken(payload.access_token), bindings };
          mine.set(topic, channel);
          channels.add(channel);
          reply("ok", { postgres_changes: bindings });
        } else if (event === "access_token") {
          const channel = mine.get(topic);
          if (channel) channel.claims = readToken(payload.access_token);
        } else if (event === "phx_leave") {
          leave(topic);
          reply("ok", {});
        } else if (event === "heartbeat") {
          reply("ok", {});
        } else {
          reply("error", { reason: `로컬 서버가 지원하지 않는 실시간 기능입니다: ${event}` });
        }
      } catch (error) {
        reply("error", { reason: error.message });
      }
    });

    socket.on("error", () => socket.close());
    socket.on("close", () => [...mine.keys()].forEach(leave));
  });

  // ---------- HTTP ----------
  async function readBody(req) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_BODY) throw new HttpError(413, "EntityTooLarge", "요청이 너무 큽니다.");
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }

  function parseJson(raw) {
    if (!raw.length) return null;
    try {
      return JSON.parse(raw.toString());
    } catch {
      throw new HttpError(400, "PGRST102", "요청 본문이 올바른 JSON이 아닙니다.");
    }
  }

  async function route(req) {
    const url = new URL(req.url, `http://${HOST}`);
    const pathname = decodeURIComponent(url.pathname);
    const raw = await readBody(req);
    await ready;

    const [, service, rest] = pathname.match(/^\/(auth|rest|storage)\/v1\/(.+)$/s) ?? [];
    if (service === "auth") return handleAuth(req, `${req.method} ${rest}`, url.searchParams, parseJson(raw));
    if (service === "storage") return handleStorage(req, rest, raw);
    if (service === "rest") {
      const claims = requestClaims(req);
      return handleRest({
        db,
        runAs: (fn) => runAs(claims, fn),
        method: req.method,
        path: rest,
        params: url.searchParams,
        body: parseJson(raw),
        headers: req.headers,
      });
    }
    throw new HttpError(404, "not_found", `로컬 서버에 없는 주소입니다: ${pathname}`);
  }

  // Postgres 에러 코드 → HTTP 상태 코드
  const statusOf = (error) => {
    if (error instanceof HttpError) return error.status;
    if (error.code === "23505" || error.code === "23503") return 409;
    if (error.code === "42501") return 403;
    return typeof error.code === "string" && error.code.length === 5 ? 400 : 500;
  };

  const server = createServer(async (req, res) => {
    const origin = req.headers.origin;
    if (origin && LOCAL_ORIGIN.test(origin)) {
      res.setHeader("access-control-allow-origin", origin);
      res.setHeader("access-control-expose-headers", "content-range");
      res.setHeader("vary", "origin");
    }
    if (req.method === "OPTIONS") {
      res.setHeader("access-control-allow-methods", "GET, HEAD, POST, PUT, PATCH, DELETE");
      res.setHeader("access-control-allow-headers", req.headers["access-control-request-headers"] ?? "*");
      res.writeHead(204).end();
      return;
    }

    let result;
    try {
      result = await route(req);
    } catch (error) {
      const status = statusOf(error);
      if (status >= 500 || error.code === "LOCAL_UNSUPPORTED") {
        console.error(`[local] ${req.method} ${req.url.split("?")[0]}:`, error.message);
      }
      result = {
        status,
        headers: error.headers,
        body: {
          code: error.code ?? "unexpected_failure",
          error_code: error.code, // 인증 클라이언트가 읽는 이름
          message: error.message,
          details: error.details ?? error.detail ?? null,
          hint: error.hint ?? null,
        },
      };
    }

    const { status, body, headers = {} } = result;
    const isRaw = typeof body === "string" || Buffer.isBuffer(body);
    res.writeHead(status, { "content-type": "application/json; charset=utf-8", ...headers });
    res.end(body === null || req.method === "HEAD" ? undefined : isRaw ? body : JSON.stringify(body));

    if (req.method !== "GET" && req.method !== "HEAD" && status < 400) {
      publishChanges().catch((error) => console.error("[local] 실시간 알림 실패:", error.message));
    }
  });

  server.on("upgrade", (req, socket, head) => {
    const allowed = !req.headers.origin || LOCAL_ORIGIN.test(req.headers.origin);
    if (!allowed || !req.url.startsWith("/realtime/v1/websocket")) {
      socket.destroy();
      return;
    }
    sockets.handleUpgrade(req, socket, head, (ws) => sockets.emit("connection", ws));
  });

  // ---------- 시작 ----------
  // 포트를 먼저 잡는다. 이미 켜져 있으면 여기서 멈춰서, 같은 DB 폴더를 두 서버가 함께 여는 일을 막는다.
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, HOST, resolve);
  });

  try {
    mkdirSync(storageRoot, { recursive: true });
    const secretFile = path.join(dataDir, "jwt-secret");
    if (!existsSync(secretFile)) writeFileSync(secretFile, randomBytes(32).toString("hex"), { mode: 0o600 });
    secret = readFileSync(secretFile, "utf8");

    db = await PGlite.create(path.join(dataDir, "db"));
    const readSql = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
    await db.exec(readSql("./bootstrap.sql"));
    // schema.sql은 여러 번 실행해도 안전하므로 켤 때마다 실행한다. 파일을 고치고 다시 켜면 반영된다.
    try {
      await db.exec(readSql("../schema.sql"));
    } catch (error) {
      throw new Error(`supabase/schema.sql 실행 실패: ${error.message}`, { cause: error });
    }

    const { rows } = await db.query(`
      select p.tablename::text as name,
             (select json_agg(json_build_object('name', a.attname, 'type', t.typname) order by a.attnum)
                from pg_attribute a join pg_type t on t.oid = a.atttypid
               where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped) as columns,
             (select json_agg(a.attname)
                from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey)
               where i.indrelid = c.oid and i.indisprimary) as primary_key
        from pg_publication_tables p
        join pg_class c on c.relname = p.tablename and c.relnamespace = 'public'::regnamespace
       where p.pubname = 'supabase_realtime' and p.schemaname = 'public'`);
    for (const row of rows) {
      if (!row.primary_key) throw new Error(`실시간 테이블 ${row.name}에 기본 키가 없습니다.`);
      tables.set(row.name, { columns: row.columns, primaryKey: row.primary_key });
      await db.exec(`create or replace trigger realtime_local_change
        after insert or update or delete on public.${ident(row.name)}
        for each row execute function realtime_local.record_change()`);
    }
  } catch (error) {
    server.close();
    await db?.close();
    throw error;
  }
  markReady();

  return {
    url: `http://${HOST}:${port}`,
    async close() {
      for (const socket of sockets.clients) socket.terminate();
      server.close();
      server.closeAllConnections();
      await db.close();
    },
  };
}
