"use client";
import { Bell } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
export default function AdminHeader() {
  return (
    <header className="h-16 border-b bg-white sticky top-0 z-20 flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        <SidebarTrigger />
        <div>
          <h1 className="font-semibold">Admin Dashboard</h1>
          <p className="text-xs text-muted-foreground">
            Restaurant Management System
          </p>
        </div>
      </div>
      <Button variant="ghost" size="icon">
        <Bell className="size-5" />
      </Button>
    </header>
  );
}
