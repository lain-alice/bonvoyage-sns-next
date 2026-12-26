// 종이비행기. 크기와 색 바꾸기는 쓰는 쪽에서 className으로 정한다.
export default function PaperPlane({ className }: { className?: string }) {
  return (
    <svg viewBox="0 -34 92 78" className={className} aria-hidden>
      <path fill="currentColor" d="m0 0 92-34-30 78-20-26-22 16 4-26z" />
      <path fill="#b9dcf3" d="M24 8 92-34 42 18 20 34z" />
    </svg>
  );
}
