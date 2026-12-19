"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { supabase } from "@/lib/supabase";
import { getAuthErrorMessage } from "@/lib/authErrors";
import { isUsernameAvailable } from "@/lib/profile";
import {
  passwordRules,
  signupSchema,
  SignupValues,
  usernameRules,
} from "@/lib/schemas";
import AuthForm from "../components/AuthForm";

export default function SignUp() {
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

    // 닉네임 중복은 DB의 unique 인덱스가 최종으로 막지만, 그때는 원인을 알 수 없는
    // 에러로 오기 때문에 먼저 확인해서 닉네임 칸에 알려준다.
    try {
      if (!(await isUsernameAvailable(username))) {
        form.setError(
          "username",
          { message: "이미 사용 중인 닉네임입니다." },
          { shouldFocus: true }
        );
        return;
      }
    } catch (e) {
      console.error(e);
      form.setError("root", {
        message: "닉네임을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      });
      return;
    }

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
    }
    // 바로 로그인됐다면 GuestGuard가 /main으로 보낸다.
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
          rules: usernameRules,
        },
        {
          name: "password",
          label: "비밀번호",
          type: "password",
          autoComplete: "new-password",
          deps: ["passwordConfirm"],
          rules: passwordRules,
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
