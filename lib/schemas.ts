import { z } from "zod";
import { POST_MAX_LENGTH } from "./posts";
import { USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH } from "./profile";

// 폼 입력값 검증 규칙을 한곳에 모아둔다.
// 같은 규칙이 supabase/schema.sql의 check 제약에도 있어서,
// 화면에서 한 번, DB에서 한 번 더 막는다.

const email = z
  .string()
  .trim()
  .min(1, "이메일을 입력해 주세요.")
  .pipe(z.email("이메일 형식이 잘못되었습니다."));

// 입력하는 동안 화면에 하나씩 체크해서 보여줄 조건
export interface FieldRule {
  label: string;
  test: (value: string) => boolean;
}

const USERNAME_PATTERN = /^[가-힣A-Za-z0-9_]+$/;
const USERNAME_LENGTH_LABEL = `${USERNAME_MIN_LENGTH}~${USERNAME_MAX_LENGTH}자`;

const isUsernameLength = (value: string) =>
  value.length >= USERNAME_MIN_LENGTH && value.length <= USERNAME_MAX_LENGTH;

export const usernameRules: FieldRule[] = [
  {
    label: USERNAME_LENGTH_LABEL,
    test: (value) => isUsernameLength(value.trim()),
  },
  {
    label: "한글, 영문, 숫자, 밑줄(_)만 사용",
    test: (value) => USERNAME_PATTERN.test(value.trim()),
  },
];

export const usernameSchema = z
  .string()
  .trim()
  .min(1, "닉네임을 입력해 주세요.")
  .refine(isUsernameLength, `닉네임은 ${USERNAME_LENGTH_LABEL}여야 합니다.`)
  .regex(
    USERNAME_PATTERN,
    "닉네임에는 한글, 영문, 숫자, 밑줄(_)만 쓸 수 있습니다."
  );

// 최소 길이는 Supabase 대시보드의 "Minimum password length"와 같게 유지한다.
const PASSWORD_MIN_LENGTH = 8;
// Supabase가 쓰는 bcrypt는 72바이트까지만 처리한다.
// 영문/숫자는 1바이트, 한글은 3바이트라서 글자 수가 아닌 바이트로 센다.
const PASSWORD_MAX_BYTES = 72;

const isPasswordLongEnough = (value: string) =>
  value.length >= PASSWORD_MIN_LENGTH;
const isPasswordShortEnough = (value: string) =>
  new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES;

export const passwordRules: FieldRule[] = [
  {
    label: `${PASSWORD_MIN_LENGTH}~${PASSWORD_MAX_BYTES}자`,
    test: (value) => isPasswordLongEnough(value) && isPasswordShortEnough(value),
  },
];

export const loginSchema = z.object({
  email,
  // 로그인할 때는 길이 규칙을 알려줄 필요 없이 입력 여부만 본다.
  password: z.string().min(1, "비밀번호를 입력해 주세요."),
});

const signupFields = z.object({
  email,
  username: usernameSchema,
  password: z
    .string()
    .refine(
      isPasswordLongEnough,
      `비밀번호는 ${PASSWORD_MIN_LENGTH}자 이상이어야 합니다.`
    )
    .refine(
      isPasswordShortEnough,
      "비밀번호가 너무 깁니다. (영문·숫자 72자, 한글 24자까지)"
    ),
  passwordConfirm: z.string().min(1, "비밀번호를 한 번 더 입력해 주세요."),
});

const passwordFields = signupFields.pick({
  password: true,
  passwordConfirm: true,
});

export const signupSchema = signupFields.refine(
  ({ password, passwordConfirm }) => password === passwordConfirm,
  {
    path: ["passwordConfirm"], // 에러를 비밀번호 확인 칸 아래에 보여준다
    message: "비밀번호가 일치하지 않습니다.",
    // refine은 원래 모든 칸이 올바를 때만 실행된다.
    // 이메일 등이 틀렸어도 비밀번호 두 칸만 채워졌으면 비교하게 한다.
    when: ({ value }) => passwordFields.safeParse(value).success,
  }
);

export const postSchema = z.object({
  post: z
    .string()
    .trim()
    .min(1, "내용을 입력해 주세요.")
    .max(POST_MAX_LENGTH, `${POST_MAX_LENGTH}글자 이하로 입력해 주세요.`),
});

export const profileNameSchema = z.object({ username: usernameSchema });

export type LoginValues = z.infer<typeof loginSchema>;
export type SignupValues = z.infer<typeof signupSchema>;
export type PostValues = z.infer<typeof postSchema>;
export type ProfileNameValues = z.infer<typeof profileNameSchema>;
