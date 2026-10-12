"use client";

import { useEffect, useState } from "react";
import { LogOut, UserCircle } from "lucide-react";
import { useRouter } from "next/navigation";

type User = {
  name: string;
  email: string;
  role: string;
};

export default function SidebarUser() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        setUser(data.user);
      });
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", {
      method: "POST",
    });

    router.push("/login");
    router.refresh();
  }

  if (!user) {
    return null;
  }

  return (
    <div
      className="
      rounded-xl
      border
      p-3
    "
    >
      <div
        className="
        flex
        items-center
        gap-3
      "
      >
        <UserCircle className="size-9" />

        <div
          className="
          group-data-[collapsible=icon]:hidden
        "
        >
          <p className="font-semibold">{user.name}</p>

          <p
            className="
            text-xs
            text-muted-foreground
            capitalize
          "
          >
            {user.role}
          </p>
        </div>
      </div>

      <button
        onClick={logout}
        className="
          mt-3
          flex
          w-full
          items-center
          gap-2
          rounded-lg
          px-2
          py-2
          text-sm
          text-red-500
          hover:bg-red-50
          group-data-[collapsible=icon]:hidden
        "
      >
        <LogOut className="size-4" />
        Logout
      </button>
    </div>
  );
}
