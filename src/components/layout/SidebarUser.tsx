"use client";

import { useEffect, useState } from "react";
import { UserCircle } from "lucide-react";
import StaffLogout from "@/components/auth/StaffLogout";

type User = {
  name: string;
  email: string;
  role: string;
};

export default function SidebarUser() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        setUser(data.user);
      })
      .catch(() => setUser(null));
  }, []);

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

      <StaffLogout />
    </div>
  );
}
