"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { getAuthErrorMessage } from "@/lib/authErrors";
import AuthForm from "../components/AuthForm";

export default function LogIn() {
  const router = useRouter();
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [warningText, setWarningText] = useState<string>("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const {
      target: { name, value },
    } = e;
    if (name === "email") {
      setEmail(value);
    } else if (name === "password") {
      setPassword(value);
    }
  };

  const signIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setWarningText(""); // 버튼 2번 클릭하면 에러메시지 초기화

    // Supabase는 에러를 throw하지 않고 { data, error } 형태로 돌려준다.
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setWarningText(getAuthErrorMessage(error, "로그인에 실패했습니다."));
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
      label: "비밀번호",
      type: "password",
      value: password,
      name: "password",
      onChange: handleChange,
      required: true,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col items-center justify-center md:p-24">
      <h2 className="font-bold text-2xl text-sky-800 mb-[30px]">로그인</h2>
      <AuthForm
        fields={fields}
        onSubmit={signIn}
        warningText={warningText}
        buttonText={"로그인"}
      />
    </div>
  );
}
