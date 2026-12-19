import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { StoreProvider } from "@/store/store-provider";
import { QueryProvider } from "@/components/query-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "sonner";
import { ErrorBoundary } from "@/components/error-boundary";
import { I18nProvider } from "@/lib/i18n";
import { ApiStatusIndicator } from "@/components/api-status-indicator";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext", "vietnamese"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  display: "swap",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "hdung7903 Workspace — Quản lý dự án phần mềm",
  description: "hdung7903 Workspace: quản lý dự án Agile/Scrum, nhân sự, timesheet, lịch và chat cho công ty phần mềm.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="h-full bg-zinc-50 antialiased dark:bg-black" suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <I18nProvider>
          <ErrorBoundary>
            <StoreProvider>
              <QueryProvider>
              <TooltipProvider>
                {children}
                <ApiStatusIndicator />
                <Toaster 
                  position="top-right" 
                  richColors 
                  closeButton
                  theme="dark"
                />
              </TooltipProvider>
              </QueryProvider>
            </StoreProvider>
          </ErrorBoundary>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

