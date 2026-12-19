"use client";

import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import useLogOut from "../../hooks/useLogOut";

export default function LogOutButton() {
  const logOut = useLogOut();

  return (
    <Button
      variant="ghost"
      size="icon"
      className="text-red-700"
      onClick={logOut}
      aria-label="로그아웃"
      title="로그아웃"
    >
      <LogOut />
    </Button>
  );
}
