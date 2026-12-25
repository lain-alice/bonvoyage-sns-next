# Bon Voyage!

> Trip Review SNS project - using Next.js

</br>

## 1. 소개

<!-- <img src="https://github.com/hwb0218/look-so-p/assets/52212226/71d1580f-27e9-43d2-96df-bb90dc3af0b8" alt="Image 1" width="100%"> -->

여행 후기 공유 SNS **Bon Voyage!**입니다. Next.js를 이용해 개발하였으며, 여행 사진과 후기 글을 업로드하여 실시간으로 공유합니다.

<https://bonvoyage-sns-next.vercel.app/>

#### 실행 방법

Node.js 26과 [Supabase](https://supabase.com) 프로젝트가 필요합니다.

1. Supabase 대시보드의 SQL Editor에서 [`supabase/schema.sql`](supabase/schema.sql) 전체를 실행합니다.
2. 저장소를 받은 뒤, 프로젝트 폴더에 `.env.local` 파일을 만들고 Supabase 프로젝트의 URL과 publishable key를 넣습니다.

```Shell
NEXT_PUBLIC_SUPABASE_URL=https://<프로젝트 ID>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable key>
```

3. 아래 명령어로 설치하고 실행합니다.

`npm`

```Shell
git clone git@github.com:lain-alice/bonvoyage-sns-next.git
cd bonvoyage-sns-next
npm install
npm run dev
```

`yarn`

```Shell
git clone git@github.com:lain-alice/bonvoyage-sns-next.git
cd bonvoyage-sns-next
yarn install
yarn run dev
```

#### Supabase 없이 로컬에서 실행

Supabase 프로젝트가 없거나 일시정지 상태여도 개발할 수 있습니다. 1, 2번 과정 없이 아래 명령어만 실행하면 됩니다.

```Shell
npm install
npm run dev:local
```

- [`supabase/local`](supabase/local)의 Node.js 서버가 Supabase를 대신합니다. DB는 [PGlite](https://pglite.dev)(Node.js 안에서 실행되는 Postgres)이며, 켤 때마다 `supabase/schema.sql`을 적용합니다.
- 데이터와 사진은 `.supabase-local` 폴더에 저장됩니다. 처음 상태로 되돌리려면 서버를 끄고 이 폴더를 지웁니다.
- 개발용이며 앱에서 쓰는 기능만 지원합니다. 배포와 최종 확인은 실제 Supabase로 합니다.

</br>

### 1.1 제작 기간 & 참여 인원

- 1차 배포: 2024/05/14 ~
- 개인 프로젝트
- 제작자: 이승현 https://lain-alice.tistory.com/

<br>

### 1.2 주요 기능

- gif 추가 예정

<br>

## 2. 사용 기술

<div>
    <img src="https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=Next.js&logoColor=white"/>
    <img src="https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=React&logoColor=white"/>
    <img src="https://img.shields.io/badge/Typescript-3178C6?style=flat-square&logo=Typescript&logoColor=white"/>
    <img src="https://img.shields.io/badge/Context--API-61DAFB?style=flat-square&logo=React&logoColor=white"/>
    <img src="https://img.shields.io/badge/Tailwindcss-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white"/>
    <img src="https://img.shields.io/badge/Shadcn/ui-000000?style=flat-square&logo=shadcnui&logoColor=white"/>
    <img src="https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=Supabase&logoColor=white"/>
    <img src="https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white"/>
</div>

### 2.1 아키텍쳐

<!-- <img src="https://github.com/hwb0218/look-so-p/assets/52212226/71d1580f-27e9-43d2-96df-bb90dc3af0b8" alt="Image 1" width="100%"> -->

### 2.2 기술적 의사결정

| 사용 기술       | 설명                                                                                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Next.js         | 라우팅, 이미지 최적화 등의 작업을 프레임워크가 제공하는 기능으로 해결하여 개발 시간 단축. SSR과 CSR을 각각 사용처에 맞게 적용.                         |
| Supabase        | 사용자 인증, Postgres 데이터베이스, 파일 저장소, 실시간 구독을 백엔드 코드 없이 구현. SQL과 RLS 정책으로 데이터 구조와 권한을 명확하게 관리 (초기 버전은 Firebase로 개발 후 이전) |
| Context API     | 로그인 상태를 AuthProvider로 앱 전체에 공유하여 페이지마다 인증 상태를 따로 확인하지 않도록 함                                                         |
| TypeScript      | 타입 에러 방지, 변수와 객체의 형태, 구성을 자동 완성으로 쉽게 파악                                                                                     |
| TailwindCSS     | Next.js 개발 환경 세팅 중에 바로 적용 가능, 색상 선택 등에 소비하는 시간을 절약하고 일관적인 CSS 형식 적용                                             |
| Shadcn/ui       | TailwindCSS로 디자인되어 있어 바로 사용 가능, 라이브러리 모듈을 import하지 않고 컴포넌트 코드를 직접 다운받는 형식이어서 의존성이 덜하고 수정이 용이함 |
| react-hook-form | shadcn/ui의 Form 컴포넌트가 react-hook-form 적용을 전제로 하고 있음. 입력값 및 예외를 Form 컴포넌트 단위로 처리 가능                                   |
| zod             | 예외 처리 관련 코드 간소화, 가독성 상승                                                                                                                |
| Vercel          | Next.js와 개발사가 같고 공식 문서에서도 Vercel 배포를 권장함, GitHub 저장소와 연결하면 push할 때마다 자동 배포됨 (GitHub Actions는 린트와 타입 체크 담당) |

</br>

## 3. 트러블슈팅

<details>
<summary><b>1. 닉네임을 바꿔도 예전 글에는 옛 닉네임이 남는 문제</b></summary>
<div markdown="1">

#### 문제

- 프로필에서 닉네임을 변경해도 이전에 작성한 글에는 변경 전 닉네임이 표시됨

#### 원인

- 글을 저장할 때 작성자의 닉네임을 게시글(`posts`)에 함께 복사해 두는 구조였음
- 같은 값이 여러 곳에 저장되어 있어, 원본을 바꿔도 복사본은 그대로 남음

#### 해결

- 닉네임과 프로필 사진을 `profiles` 테이블 한 곳에만 저장하고, `posts`의 `username` 컬럼은 제거
- `posts.user_id`를 `profiles`의 외래 키로 연결하고, 글을 조회할 때 작성자 정보를 조인

```ts
profiles!posts_user_id_profiles_fkey(username, avatar_url)
```

</div>
</details>

<details>
<summary><b>2. 코드는 문제없는데 Vercel 배포가 실패하는 문제</b></summary>
<div markdown="1">

#### 문제

- 로컬 빌드는 성공하지만 Vercel 배포는 실패함

#### 원인

- 처음에는 환경변수 누락을 의심했으나, 배포 로그에서 실제 원인을 확인함
- Vercel 프로젝트에 설정된 Node.js 20의 지원이 종료된 상태였음

```
Found invalid or discontinued Node.js Version: "20.x". Please set Node.js Version to 26.x
```

#### 해결

- `package.json`의 `engines`에 Node.js 버전을 명시하고, GitHub Actions도 같은 버전으로 통일

```json
"engines": { "node": "26.x" }
```

</div>
</details>

<details>
<summary><b>3. 비밀번호 확인 칸의 검사 시점</b></summary>
<div markdown="1">

#### 문제

- 비밀번호 확인 기능에서 두 가지 경우를 따로 처리해야 했음
  - 이메일 등 다른 칸이 틀리면 비밀번호 불일치 메시지가 함께 나오지 않음
  - 불일치 메시지가 나온 뒤 비밀번호 칸을 고쳐 값을 맞춰도 메시지가 남음

#### 원인

- zod의 `refine`은 기본적으로 다른 칸의 검사를 모두 통과해야 실행됨
- react-hook-form은 제출 후 값이 바뀌면 바뀐 칸의 에러만 갱신하므로, 비밀번호를 고쳐도 비밀번호 확인 칸의 에러는 그대로임

#### 해결

- `refine`의 `when` 옵션으로, 비밀번호 두 칸만 올바르면 비교하도록 변경
- 비밀번호 칸에 `deps: ["passwordConfirm"]`을 지정해 확인 칸도 함께 다시 검사

</div>
</details>

<!-- <details>
<summary><b>1. throw Error의 에러 전파</b></summary>
<div markdown="1">

#### 문제

- 등록 상품 수정 시 이미지를 제외한 입력 필드만 변경했을 경우 invalidateQueries가 호출되지 않음

#### 원인

- throw된 에러는 catch block에서 처리하지 않으면 호출자 방향으로 점진적 전파된다.
- storageService.deleteFiles 메소드 내부에서 fileURLs 인자가 배열이 아니거나 undefined일 경우 throw Error를 던지므로
  다음 코드가 실행되지 않고 호출자의 catch block으로 코드 흐름이 넘어갔음

<img width="750" alt="스크린샷 2024-02-06 오후 8 49 43" src="https://github.com/hwb0218/look-so-p/assets/52212226/81e32c2e-0ed4-41fb-9c80-d3ff1df373d2">

#### 해결

- 에러를 던지지 않도록 throw Error 코드를 제거

<img width="750" alt="스크린샷 2024-02-06 오후 8 49 59" src="https://github.com/hwb0218/look-so-p/assets/52212226/4293e49d-8760-4dbd-a654-2cda8fa032db">

</div>
</details> -->

### Commit Convention

|  Message   | 설명                                                        |
| :--------: | :---------------------------------------------------------- |
|   [feat]   | 새로운 기능 추가                                            |
|   [fix]    | 버그 수정                                                   |
|  [design]  | CSS 등 사용자 UI 디자인 변경                                |
|  [style]   | 코드 포맷 변경, 세미콜론 누락, 코드수정이 없는 경우.        |
| [refactor] | 코드 리팩토링                                               |
| [comment]  | 주석 추가 및 변경                                           |
|   [docs]   | 문서 수정                                                   |
|   [test]   | 테스트 코드 작업을할 경우                                   |
|  [chore]   | 빌드 테스트 업데이트, 패키지 매니저 설정, gitignore 등 수정 |
|  [rename]  | 파일, 폴더명 수정                                           |
|  [remove]  | 파일, 폴더 삭제                                             |
