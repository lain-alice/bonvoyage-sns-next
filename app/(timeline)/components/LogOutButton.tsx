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
    >
      <LogOut />
    </Button>
  );
}
