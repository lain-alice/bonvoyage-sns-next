// npm run dev:local
// 로컬 Supabase 서버를 켜고, 앱이 그 서버를 쓰도록 주소를 바꿔서 next dev를 실행한다.
// .env.local은 건드리지 않는다. (실행할 때 넘긴 환경변수가 .env.local보다 우선한다)

import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startLocalSupabase } from "./server.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const port = Number(process.env.LOCAL_SUPABASE_PORT ?? 54321);
const publishableKey = "sb_publishable_local"; // 로컬 전용이라 비밀이 아니다.

let supabase;
try {
  supabase = await startLocalSupabase({
    port,
    dataDir: path.join(root, ".supabase-local"),
    publishableKey,
  });
} catch (error) {
  console.error(
    error.code === "EADDRINUSE"
      ? `포트 ${port}을 이미 쓰고 있습니다. dev:local이 다른 터미널에서 켜져 있는지 확인해 주세요.`
      : `로컬 Supabase를 켜지 못했습니다.\n${error.message}`
  );
  process.exit(1);
}
console.log(`로컬 Supabase: ${supabase.url} (데이터: .supabase-local)`);

const next = spawn(
  process.execPath,
  [path.join(root, "node_modules/next/dist/bin/next"), "dev", ...process.argv.slice(2)],
  {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: supabase.url,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: publishableKey,
    },
  }
);

// Ctrl+C는 next에도 전달된다. next가 끝나면 DB를 안전하게 닫고 끝낸다.
process.on("SIGINT", () => {});
process.on("SIGTERM", () => next.kill("SIGTERM"));
next.on("exit", async (code) => {
  await supabase.close();
  process.exit(code ?? 0);
});
