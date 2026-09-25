import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import AppSidebar from "./AppSidebar";
import AdminHeader from "./AdminHeader";

export default function AdminLayout({children}:{children:React.ReactNode}){
 return <SidebarProvider style={{"--sidebar-width":"256px","--sidebar-width-icon":"64px"} as React.CSSProperties}>
  <AppSidebar/>
  <SidebarInset><AdminHeader/><main className="min-h-screen bg-white p-6">{children}</main></SidebarInset>
 </SidebarProvider>;
}
