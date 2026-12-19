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
      <div className="flex min-h-screen items-start justify-center overflow-y-scroll">
        {children}
      </div>
    </AuthGuard>
  );
}
