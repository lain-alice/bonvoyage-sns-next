"use client";

import { useEffect, useRef } from "react";

// 목록 맨 아래에 두는 빈 요소. 화면에 보이면 onVisible을 호출한다. (무한 스크롤)
//
// 사용하는 쪽에서 key={posts.length}를 주면, 글이 추가될 때마다 새로 만들어진다.
// 새로 만들어진 observer는 처음에 "지금 보이는지"를 한 번 알려주므로,
// 화면이 길어서 불러온 뒤에도 여전히 바닥이 보이면 다음 페이지를 이어서 불러온다.
export default function LoadMoreTrigger({
  onVisible,
}: {
  onVisible: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onVisible();
      },
      { rootMargin: "200px" } // 바닥에 닿기 조금 전에 미리 불러온다
    );
    observer.observe(element);

    return () => observer.disconnect();
  }, [onVisible]);

  return (
    <div ref={ref} className="py-4 text-center text-sm text-muted-foreground">
      더 불러오는 중...
    </div>
  );
}
