'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AppHeader } from "./app-header"
import { DemoBanner } from "./demo-banner"

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const pathname = usePathname();
  const isChatPage = pathname?.startsWith('/chat');

  return (
    <SidebarProvider>
      {/* Brand new premium shadcn sidebar-07 collapsible sidebar */}
      <AppSidebar />
      
      <SidebarInset className="flex flex-col h-screen min-w-0 overflow-hidden bg-zinc-50/40 dark:bg-zinc-950/20">
        {/* Custom header containing Breadcrumbs, Notifications popover, and Role Mode indicator */}
        <AppHeader />
        <DemoBanner />
        
        {/* Responsive Content Area */}
        {isChatPage ? (
          <main className="flex-1 overflow-hidden flex flex-col">
            {children}
          </main>
        ) : (
          <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-8">
            <div className="mx-auto max-w-7xl space-y-8 animate-fade-in duration-300">
              {children}
            </div>
          </main>
        )}
      </SidebarInset>
    </SidebarProvider>
  );
};
