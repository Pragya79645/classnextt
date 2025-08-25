import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import { SidebarProvider, Sidebar, SidebarInset } from "@/components/ui/sidebar";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <div className="min-h-screen w-full bg-background">
        <Sidebar>
          {/* Sidebar content can be added here if needed */}
        </Sidebar>
        <div className="flex flex-col">
          <Navbar />
          <SidebarInset>
            <main className="flex-1 p-4 sm:p-6 lg:p-8">
                {children}
            </main>
          </SidebarInset>
        </div>
      </div>
    </SidebarProvider>
  );
}
