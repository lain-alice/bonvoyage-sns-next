"use client";

import { useId } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { POST_MAX_LENGTH } from "@/lib/posts";
import { postSchema, PostValues } from "@/lib/schemas";
import useImageFile from "../../hooks/useImageFile";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ImageUp, ImagePlus } from "lucide-react";

interface PostEditorProps {
  defaultValue?: string;
  // 화면에는 보이지 않고 스크린 리더만 읽는 이름
  label?: string;
  placeholder?: string;
  submitText: string;
  // 성공하면 resolve, 실패하면 throw
  onSubmit: (post: string, file: File | null) => Promise<void>;
  // 성공 후 입력창을 비울지 (새 글 작성: 비움, 수정: 닫히므로 필요 없음)
  resetOnSuccess?: boolean;
  className?: string;
}

// 새 글 작성(PostForm)과 글 수정(EditPostForm)이 함께 쓰는 입력 폼
export default function PostEditor({
  defaultValue = "",
  label,
  placeholder,
  submitText,
  onSubmit,
  resetOnSuccess = false,
  className,
}: PostEditorProps) {
  // 페이지에 이미지 input이 여러 개 있어도 label이 엉뚱한 input을 열지 않도록 고유 id 사용
  const fileInputId = useId();
  const { file, setFile, onFileChange } = useImageFile();

  const form = useForm<PostValues>({
    resolver: zodResolver(postSchema),
    defaultValues: { post: defaultValue },
  });
  const { isSubmitting } = form.formState; // 제출 중이면 버튼을 막아 중복 제출 방지

  const submit = async ({ post }: PostValues) => {
    try {
      await onSubmit(post, file);
      if (resetOnSuccess) {
        form.reset({ post: "" });
        setFile(null);
      }
    } catch (e) {
      console.error(e);
      form.setError("root", { message: "저장에 실패했습니다. 다시 시도해 주세요." });
    }
  };

  return (
    <Form {...form}>
      <form
        className={`flex flex-col w-full gap-4 ${className ?? ""}`}
        onSubmit={form.handleSubmit(submit)}
        noValidate
      >
        <FormField
          control={form.control}
          name="post"
          render={({ field }) => (
            <FormItem>
              {label && <FormLabel className="sr-only">{label}</FormLabel>}
              <FormControl>
                <Textarea
                  rows={3}
                  maxLength={POST_MAX_LENGTH}
                  placeholder={placeholder}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {form.formState.errors.root && (
          <p role="alert" className="text-sm text-destructive">
            {form.formState.errors.root.message}
          </p>
        )}
        <div className="flex justify-between items-center">
          <label
            className="flex h-11 w-11 cursor-pointer items-center text-primary"
            htmlFor={fileInputId}
            title={file ? `선택한 이미지: ${file.name}` : "이미지 추가"}
          >
            {file ? <ImagePlus /> : <ImageUp />}
            <span className="sr-only">이미지 추가</span>
          </label>
          {/* 기본 파일 input은 꾸미기 어려워서 숨기고 위의 label을 꾸민다 */}
          <input
            className="hidden"
            onChange={onFileChange}
            type="file"
            id={fileInputId}
            accept="image/*"
          />
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "저장 중..." : submitText}
          </Button>
        </div>
      </form>
    </Form>
  );
}
