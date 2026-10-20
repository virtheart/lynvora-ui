import type { Metadata } from "next";
import { Geist } from "next/font/google";
import AppLoader from "@/components/app-loader";
import RefCapture from "@/components/ref-capture";
import TicketHandoff from "@/components/ticket-handoff";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Lynvora",
  // canonical / sitemap 里的相对路径靠它拼成绝对 URL，部署时把 NEXT_PUBLIC_SITE_URL 指到正式域名
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-CN"
      className={`${geistSans.variable} antialiased`}
    >
      <body>
        <AppLoader />
        <TicketHandoff />
        <RefCapture />
        {children}
      </body>
    </html>
  );
}
