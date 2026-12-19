import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Next.js 16부터 `next lint`가 없어져서 ESLint를 직접 실행한다. (npm run lint → eslint .)
// 예전 .eslintrc.json 대신 새 형식(flat config)으로 작성한다.
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
