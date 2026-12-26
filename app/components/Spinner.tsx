import PaperPlane from "./PaperPlane";

export default function Spinner() {
  return (
    <div role="status" className="flex h-screen items-center justify-center">
      <PaperPlane className="plane-float w-16 text-primary" />
      <span className="sr-only">불러오는 중</span>
    </div>
  );
}
