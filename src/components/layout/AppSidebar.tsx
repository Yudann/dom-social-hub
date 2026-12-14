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
  ChefHat,
  Coffee,
  Table2,
  Users,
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
import SidebarUser from "./SidebarUser";
import BrandLogo from "@/components/brand/BrandLogo";
const groups = [
  [
    "MAIN",
    [
      ["Dashboard", "/admin/dashboard", LayoutDashboard],
      ["Products", "/admin/products", Utensils],
      ["Categories", "/admin/categories", Tags],
      ["Tables", "/admin/tables", Table2],
    ],
  ],
  [
    "TRANSACTION",
    [
      ["Orders", "/admin/orders", ShoppingCart],
      ["Payment Settings", "/admin/payments", CreditCard],
      ["Rekonsiliasi", "/admin/reconciliation", FileText],
      ["Keputusan pesanan", "/admin/order-decisions", FileText],
    ],
  ],
  [
    "MANAGEMENT",
    [
      ["Stock", "/admin/stocks", Boxes],
      ["Reports", "/admin/reports", FileText],
      ["Pengguna", "/admin/users", Users],
    ],
  ],
  [
    "OPERATIONS",
    [
      ["Kitchen", "/kitchen", ChefHat],
      ["Bar", "/bar", Coffee],
    ],
  ],
] as const;
export default function AppSidebar() {
  const path = usePathname();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="p-4">
          <BrandLogo className="w-32 group-data-[collapsible=icon]:hidden" />
          <b className="hidden text-xl font-black text-brand-red group-data-[collapsible=icon]:block">
            D
          </b>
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
                    render={<Link href={href} />}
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
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarUser />
      </SidebarFooter>
    </Sidebar>
  );
}
