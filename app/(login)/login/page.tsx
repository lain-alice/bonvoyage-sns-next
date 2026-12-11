"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { supabase } from "@/lib/supabase";
import { getAuthErrorMessage } from "@/lib/authErrors";
import { loginSchema, LoginValues } from "@/lib/schemas";
import AuthForm from "../components/AuthForm";

export default function LogIn() {
  const router = useRouter();
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  // 여기까지 왔다면 zod 검증은 이미 통과한 상태
  const signIn = async (values: LoginValues) => {
    // Supabase는 에러를 throw하지 않고 { data, error } 형태로 돌려준다.
    const { error } = await supabase.auth.signInWithPassword(values);

    if (error) {
      form.setError("root", {
        message: getAuthErrorMessage(error, "로그인에 실패했습니다."),
      });
      return;
    }

    router.push("/main");
  };

  return (
    <AuthForm
      title="로그인"
      form={form}
      onSubmit={signIn}
      buttonText="로그인"
      fields={[
        { name: "email", label: "이메일", type: "email", autoComplete: "email" },
        {
          name: "password",
          label: "비밀번호",
          type: "password",
          autoComplete: "current-password",
        },
      ]}
    />
  );
}
