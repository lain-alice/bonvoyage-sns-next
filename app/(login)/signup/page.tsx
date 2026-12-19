"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { supabase } from "@/lib/supabase";
import { getAuthErrorMessage } from "@/lib/authErrors";
import { signupSchema, SignupValues } from "@/lib/schemas";
import AuthForm from "../components/AuthForm";

export default function SignUp() {
  const router = useRouter();
  const [notice, setNotice] = useState("");
  const form = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: "",
      username: "",
      password: "",
      passwordConfirm: "",
    },
  });

  const signUp = async ({ email, username, password }: SignupValues) => {
    setNotice("");

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      // 닉네임은 사용자 정보(user_metadata)에 넣어 보내면,
      // DB 트리거가 이 값으로 profiles 행을 만든다. (supabase/schema.sql)
      options: { data: { username } },
    });

    if (error) {
      form.setError("root", {
        message: getAuthErrorMessage(error, "회원가입에 실패했습니다."),
      });
      return;
    }

    // 대시보드에서 "Confirm email"이 켜져 있으면 세션 없이 가입만 된다.
    if (!data.session) {
      setNotice("인증 메일을 보냈습니다. 메일의 링크를 누른 뒤 로그인해 주세요.");
      return;
    }

    router.push("/main");
  };

  return (
    <AuthForm
      title="회원가입"
      form={form}
      onSubmit={signUp}
      buttonText="회원가입"
      notice={notice}
      fields={[
        { name: "email", label: "이메일", type: "email", autoComplete: "email" },
        {
          name: "username",
          label: "닉네임",
          type: "text",
          autoComplete: "nickname",
        },
        {
          name: "password",
          label: "비밀번호",
          type: "password",
          autoComplete: "new-password",
          deps: ["passwordConfirm"],
        },
        {
          name: "passwordConfirm",
          label: "비밀번호 확인",
          type: "password",
          autoComplete: "new-password",
        },
      ]}
    />
  );
}
