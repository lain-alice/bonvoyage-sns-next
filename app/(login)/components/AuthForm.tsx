"use client";

import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { FieldRule } from "@/lib/schemas";
import FieldRules from "./FieldRules";
import PasswordInput from "./PasswordInput";

interface Field<T extends FieldValues> {
  name: Path<T>;
  label: string;
  type: "email" | "password" | "text";
  // 브라우저 자동완성/비밀번호 관리자가 알맞은 값을 채우도록 알려준다.
  autoComplete: string;
  // 이 칸이 바뀌면 함께 다시 검사할 칸 (예: 비밀번호 → 비밀번호 확인)
  deps?: Path<T>[];
  // 입력하는 동안 충족 여부를 보여줄 조건
  rules?: FieldRule[];
}

interface AuthFormProps<T extends FieldValues> {
  title: string;
  form: UseFormReturn<T>;
  fields: Field<T>[];
  onSubmit: (values: T) => Promise<void>;
  buttonText: string;
  // 에러가 아닌 안내 문구 (예: 인증 메일 발송)
  notice?: string;
}

// 로그인/회원가입이 함께 쓰는 폼 레이아웃.
// 입력값 관리와 검증은 react-hook-form + zod(lib/schemas.ts)가 맡는다.
export default function AuthForm<T extends FieldValues>({
  title,
  form,
  fields,
  onSubmit,
  buttonText,
  notice,
}: AuthFormProps<T>) {
  const { isSubmitting, errors } = form.formState;

  return (
    <main className="mx-auto w-full max-w-md px-6 py-10 md:self-center md:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
      <hr className="step-rule mb-8 mt-4 text-primary" />
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6"
          noValidate // 브라우저 기본 검사 말고 zod 메시지를 보여준다
        >
          {fields.map((field) => (
            <FormField
              key={field.name}
              control={form.control}
              name={field.name}
              rules={{ deps: field.deps }}
              render={({ field: input }) => (
                <FormItem>
                  <FormLabel>{field.label}</FormLabel>
                  <FormControl>
                    {field.type === "password" ? (
                      <PasswordInput
                        autoComplete={field.autoComplete}
                        {...input}
                      />
                    ) : (
                      <Input
                        type={field.type}
                        autoComplete={field.autoComplete}
                        {...input}
                      />
                    )}
                  </FormControl>
                  {field.rules && (
                    <FieldRules rules={field.rules} value={input.value} />
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}
          <div className="flex flex-col items-center justify-center min-h-20">
            {/* 서버(Supabase)에서 온 에러는 root 에러로 보여준다 */}
            {errors.root && (
              <p role="alert" className="my-2 text-destructive">
                {errors.root.message}
              </p>
            )}
            {notice && (
              <p role="status" className="my-2 text-center text-primary">
                {notice}
              </p>
            )}
            <Button
              className="w-full"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "처리 중..." : buttonText}
            </Button>
          </div>
        </form>
      </Form>
    </main>
  );
}
