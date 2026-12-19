import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function useLogOut() {
  const router = useRouter();

  return async () => {
    if (!confirm("로그아웃 하시겠습니까?")) return;
    await supabase.auth.signOut();
    router.push("/");
  };
}
