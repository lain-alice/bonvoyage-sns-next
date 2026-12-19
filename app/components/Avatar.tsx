import Image from "next/image";
import { CircleUserRound } from "lucide-react";
import { cn } from "@/lib/utils";

interface AvatarProps {
  src?: string | null;
  size: number; // px
  className?: string;
}

// 프로필 사진. 사진이 없으면 기본 아이콘을 보여준다.
export default function Avatar({ src, size, className }: AvatarProps) {
  if (!src) {
    return (
      <CircleUserRound
        strokeWidth={1}
        width={size}
        height={size}
        className={cn("shrink-0 text-muted-foreground", className)}
        aria-hidden
      />
    );
  }

  return (
    <Image
      src={src}
      alt="프로필 사진"
      width={size}
      height={size}
      className={cn("shrink-0 rounded-full object-cover", className)}
      style={{ width: size, height: size }}
    />
  );
}
