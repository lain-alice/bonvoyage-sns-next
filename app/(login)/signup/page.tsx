"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { getAuthErrorMessage } from "@/lib/authErrors";
import AuthForm from "../components/AuthForm";

export default function SignUp() {
  const router = useRouter();
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [username, setUsername] = useState<string>("");
  const [warningText, setWarningText] = useState<string>("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const {
      target: { name, value },
    } = e;
    if (name === "email") {
      setEmail(value);
    } else if (name === "username") {
      setUsername(value);
    } else if (name === "password") {
      setPassword(value);
    }
  };

  const signUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setWarningText(""); // 버튼 2번 클릭하면 에러메시지 초기화

    if (!email || !password || !username) return;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      // 닉네임은 사용자 정보(user_metadata)에 함께 저장
      options: { data: { username } },
    });

    if (error) {
      setWarningText(getAuthErrorMessage(error, "회원가입에 실패했습니다."));
      return;
    }

    // 대시보드에서 "Confirm email"이 켜져 있으면 세션 없이 가입만 된다.
    if (!data.session) {
      setWarningText("인증 메일을 보냈습니다. 메일의 링크를 누른 뒤 로그인해 주세요.");
      return;
    }

    router.push("/main");
  };

  const fields = [
    {
      label: "이메일",
      type: "email",
      value: email,
      name: "email",
      onChange: handleChange,
      required: true,
    },
    {
      label: "닉네임",
      type: "text",
      value: username,
      name: "username",
      onChange: handleChange,
      required: true,
    },
    {
      label: "비밀번호",
      type: "password",
      value: password,
      name: "password",
      onChange: handleChange,
      required: true,
    },
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-screen w-auto md:p-24">
      <h2 className="font-bold text-2xl text-sky-800 mb-[30px]">회원가입</h2>
      <AuthForm
        fields={fields}
        onSubmit={signUp}
        warningText={warningText}
        buttonText={"회원가입"}
      />
    </div>
  );
}
