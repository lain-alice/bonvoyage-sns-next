"use client";

import { Check, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFormField } from "@/components/ui/form";
import type { FieldRule } from "@/lib/schemas";

interface FieldRulesProps {
  rules: FieldRule[];
  value: string;
}

// 입력칸 아래에 조건을 보여주고, 입력하는 동안 충족한 조건을 파란색 체크로 바꾼다.
export default function FieldRules({ rules, value }: FieldRulesProps) {
  // FormControl이 이 id를 입력칸의 aria-describedby로 연결해 둔다.
  const { formDescriptionId } = useFormField();

  return (
    <ul id={formDescriptionId} className="space-y-1 text-sm">
      {rules.map(({ label, test }) => {
        const passed = test(value);
        const Icon = passed ? Check : Circle;

        return (
          <li
            key={label}
            className={cn(
              "flex items-center gap-1.5",
              passed ? "font-semibold text-primary" : "text-muted-foreground"
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {label}
            {/* 색과 아이콘을 볼 수 없는 스크린 리더 사용자에게도 알려준다 */}
            <span className="sr-only">{passed ? "충족" : "미충족"}</span>
          </li>
        );
      })}
    </ul>
  );
}
