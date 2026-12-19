import { useState } from "react";
import { MAX_IMAGE_SIZE } from "@/lib/storage";

// 글 작성/수정 폼에서 함께 쓰는 이미지 선택 로직
export default function useImageFile() {
  const [file, setFile] = useState<File | null>(null);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    // 같은 파일을 다시 골라도 onChange가 호출되도록 input을 비운다.
    e.target.value = "";
    if (!selected) return;

    if (selected.size > MAX_IMAGE_SIZE) {
      alert("5MB 이하의 파일만 업로드 가능합니다.");
      return;
    }
    setFile(selected);
  };

  return { file, setFile, onFileChange };
}
