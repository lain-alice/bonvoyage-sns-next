import { z } from "zod";
import { POST_MAX_LENGTH } from "./posts";
import { USERNAME_MAX_LENGTH } from "./profile";

// 폼 입력값 검증 규칙을 한곳에 모아둔다.
// 같은 규칙이 supabase/schema.sql의 check 제약에도 있어서,
// 화면에서 한 번, DB에서 한 번 더 막는다.

const email = z
  .string()
  .trim()
  .min(1, "이메일을 입력해 주세요.")
  .pipe(z.email("이메일 형식이 잘못되었습니다."));

export const usernameSchema = z
  .string()
  .trim()
  .min(1, "닉네임을 입력해 주세요.")
  .max(USERNAME_MAX_LENGTH, `닉네임은 ${USERNAME_MAX_LENGTH}글자 이하여야 합니다.`);

export const loginSchema = z.object({
  email,
  // 로그인할 때는 길이 규칙을 알려줄 필요 없이 입력 여부만 본다.
  password: z.string().min(1, "비밀번호를 입력해 주세요."),
});

export const signupSchema = z.object({
  email,
  username: usernameSchema,
  // Supabase 기본 최소 길이(6자)와 맞춘다.
  password: z.string().min(6, "비밀번호는 6글자 이상이어야 합니다."),
});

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
