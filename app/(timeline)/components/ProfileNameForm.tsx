"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { isDuplicateError, USERNAME_MAX_LENGTH } from "@/lib/profile";
import { profileNameSchema, ProfileNameValues } from "@/lib/schemas";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check, X } from "lucide-react";

interface ProfileNameFormProps {
  defaultValue: string;
  onSave: (username: string) => Promise<void>;
  onCancel: () => void;
}

export default function ProfileNameForm({
  defaultValue,
  onSave,
  onCancel,
}: ProfileNameFormProps) {
  const form = useForm<ProfileNameValues>({
    resolver: zodResolver(profileNameSchema),
    defaultValues: { username: defaultValue },
  });
  const { isSubmitting } = form.formState;

  const submit = async ({ username }: ProfileNameValues) => {
    try {
      await onSave(username);
    } catch (e) {
      if (isDuplicateError(e)) {
        form.setError("username", { message: "이미 사용 중인 닉네임입니다." });
        return;
      }
      console.error(e);
      form.setError("username", { message: "닉네임 변경에 실패했습니다." });
    }
  };

  return (
    <Form {...form}>
      {/* form으로 감싸서 Enter 키로도 저장되게 한다 */}
      <form onSubmit={form.handleSubmit(submit)} noValidate>
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <div className="flex gap-1">
                <FormControl>
                  <Input
                    placeholder="닉네임"
                    maxLength={USERNAME_MAX_LENGTH}
                    autoFocus
                    {...field}
                  />
                </FormControl>
                <Button
                  type="submit"
                  variant="outline"
                  size="icon"
                  disabled={isSubmitting}
                  aria-label="닉네임 저장"
                >
                  <Check className="w-4 h-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={onCancel}
                  aria-label="닉네임 수정 취소"
                >
                  <X className="w-4 h-4 text-destructive" />
                </Button>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
      </form>
    </Form>
  );
}
