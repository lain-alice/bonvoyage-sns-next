import Nav from "./components/Nav";
import AuthGuard from "./components/AuthGuard";

export default function TimelineLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <Nav />
      {/* 메뉴가 화면에 고정되어 있어서 그 자리만큼 비워 둔다 (휴대폰: 아래, PC: 왼쪽) */}
      <div className="min-h-screen pb-14 md:pb-0 md:pl-52">{children}</div>
    </AuthGuard>
  );
}
