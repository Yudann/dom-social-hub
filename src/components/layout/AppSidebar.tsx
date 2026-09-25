"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Utensils,
  Tags,
  ShoppingCart,
  CreditCard,
  Boxes,
  FileText,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
const groups = [
  [
    "MAIN",
    [
      ["Dashboard", "/admin/dashboard", LayoutDashboard],
      ["Products", "/admin/products", Utensils],
      ["Categories", "/admin/categories", Tags],
    ],
  ],
  [
    "TRANSACTION",
    [
      ["Orders", "/admin/orders", ShoppingCart],
      ["Payments", "/admin/payments", CreditCard],
    ],
  ],
  [
    "MANAGEMENT",
    [
      ["Stock", "/admin/stocks", Boxes],
      ["Reports", "/admin/reports", FileText],
    ],
  ],
] as const;
export default function AppSidebar() {
  const path = usePathname();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="p-4">
          <b className="group-data-[collapsible=icon]:hidden">Dapur Ina Aina</b>
          <p className="text-sm text-muted-foreground group-data-[collapsible=icon]:hidden">
            Restaurant System
          </p>
          <b className="hidden group-data-[collapsible=icon]:block">DIA</b>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {groups.map(([label, items]) => (
          <SidebarGroup key={label}>
            <SidebarGroupLabel>{label}</SidebarGroupLabel>
            <SidebarMenu>
              {items.map(([title, href, Icon]) => (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton
                    asChild
                    isActive={path === href}
                    tooltip={title}
                    className="
      h-11
      rounded-xl
      transition-all
      duration-200
      hover:bg-muted
      data-[active=true]:bg-primary/10
      data-[active=true]:text-primary
    "
                  >
                    <Link
                      href={href}
                      className="
        flex
        items-center
        gap-3
        w-full
      "
                    >
                      <Icon
                        className="
          size-5
          shrink-0
        "
                      />

                      <span
                        className="
          truncate
          transition-all
          duration-200
          group-data-[collapsible=icon]:hidden
        "
                      >
                        {title}
                      </span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <div className="rounded-xl border p-3">
          <b className="group-data-[collapsible=icon]:hidden">Admin</b>
          <p className="text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
            Restaurant Owner
          </p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
