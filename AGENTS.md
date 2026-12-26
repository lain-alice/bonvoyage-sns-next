<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## 프로젝트 작업 규칙

여행 후기 공유 SNS. 사용자에게는 한국어 해요체로, 과정을 따라갈 수 있게 설명한다.

### 브랜치와 배포

- `dev`: 평소 작업하는 브랜치. 새 작업은 최신 `dev`에서 시작한다.
- `main`: 배포용. `dev → main` PR로만 합치고, 합치면 Vercel이 자동 배포한다.
- `feat/firebase`: 초기 Firebase 코드 보존용. 수정하거나 삭제하지 않는다.
- 커밋과 푸시는 사용자가 요청할 때만 한다. 커밋 메시지는 `feat: 한국어 설명` 형식으로 쓴다.
- GitHub Actions는 린트와 타입 검사만 한다. 커밋 전에 `npm run lint`와 `npx next typegen && npx tsc --noEmit`을 통과시킨다.
- 저장소가 공개이므로 작업 목록, 비밀번호, 키를 파일이나 Issues에 올리지 않는다.

### 실행

- `npm run dev:local`: Supabase 없이 실행. `supabase/local`의 Node.js 서버(PGlite)가 대신하고 데이터는 `.supabase-local`에 저장된다. `.env.local`이 없어도 된다.
- `npm run dev`: `.env.local`의 실제 Supabase로 실행. 무료 프로젝트라 일시정지 상태일 수 있다.
- 두 환경의 계정과 글은 서로 옮겨지지 않는다. 로컬 서버는 앱이 쓰는 기능만 지원하므로, 새 Supabase 기능을 쓰면 `supabase/local`에도 추가해야 할 수 있다.

### 데이터베이스

- DB 구조와 권한(RLS)은 `supabase/schema.sql` 하나로 관리하고, 여러 번 실행해도 안전하게 쓴다.
- `dev:local`은 켤 때마다 이 파일을 적용한다. 실제 Supabase에는 사용자가 SQL Editor에서 직접 실행해야 반영된다.
- 닉네임 규칙은 `lib/schemas.ts`와 `schema.sql`을, 비밀번호 최소 길이는 `lib/schemas.ts`, `supabase/local/server.mjs`, Supabase 대시보드를 같게 유지한다.
- SMTP를 설정하기 전에는 이메일 인증을 켜지 않는다. 켜면 다른 사람이 가입할 수 없다.

### 디자인

- beatmania IIDX 12 HAPPY SKY에서 따온 하늘 컨셉. 쨍한 하늘색과 흰색, 구분선이 중심이다. 색은 `app/globals.css`의 CSS 변수, 하늘 배경은 `.sky`와 `.sky-band`를 쓴다.
- 본문은 Pretendard, 로고와 날짜는 Outfit(`font-brand`)을 쓴다.
- 화면별 모양: 첫 화면과 타임라인은 처음 시안(얇은 사선과 원 `SkyLines`, 작은 `12.20` 날짜, 굵기가 같은 선)을, 로그인, 회원가입, 프로필은 새 시안(두께가 바뀌는 원호 `SkyArcs`, 강조선 `.step-rule`)을 쓴다. 프로필은 날짜를 크게 쓰고 같은 날 글을 묶는다(`groupByDay`).
- 제목 글자에는 가로선 같은 효과를 넣지 않고, 원본 로고나 이미지도 그대로 쓰지 않는다.
- 움직임: 등장 효과는 첫 화면과 로그인에 모으고, 나머지는 구름이 흐르는 정도로 차분하게 둔다. 공통 속도 곡선은 `--ease-settle`이고, "동작 줄이기" 설정에서는 모두 꺼진다.
