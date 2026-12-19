"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";

// 눈 모양 버튼으로 입력한 비밀번호를 보거나 숨길 수 있는 입력칸.
export default function PasswordInput(
  props: Omit<ComponentProps<typeof Input>, "type" | "className">
) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        // Edge가 자체로 보여주는 눈 버튼은 숨겨서 두 개가 겹치지 않게 한다.
        className="pr-10 [&::-ms-reveal]:hidden"
      />
      <button
        type="button" // 기본값이 submit이라, 누를 때 폼이 제출되지 않게 한다
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "비밀번호 숨기기" : "비밀번호 보기"}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Icon className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
