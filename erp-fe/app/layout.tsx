import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { StoreProvider } from "@/store/store-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "sonner";
import { ErrorBoundary } from "@/components/error-boundary";
import { ApiStatusIndicator } from "@/components/api-status-indicator";

const geistSans = Geist({
  variable: "--font-font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Hệ thống Quản lý Doanh nghiệp ERP",
  description: "Dự án ERP tích hợp Quản lý nhân sự, Chấm công, Agile Board, Calendar và Chat.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="h-full bg-zinc-50 antialiased dark:bg-black" suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <ErrorBoundary>
            <StoreProvider>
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
            </StoreProvider>
          </ErrorBoundary>
        </ThemeProvider>
      </body>
    </html>
  );
}

