import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import Script from "next/script";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://meme.vividcats.org"),
  title: "梗圖喵喵｜每天更新好笑梗圖、AI 正妹專欄",
  description: "每天更新繁體中文與英文好笑梗圖、貓咪梗圖、上班族梗圖，還有 AI 正妹專欄與 AI 貓咪圖鑑，免費看、免費分享。",
  openGraph: {
    title: "梗圖喵喵｜每天更新好笑梗圖",
    description: "好笑梗圖、貓咪梗圖、AI 正妹專欄，每天更新。",
    url: "https://meme.vividcats.org",
    siteName: "梗圖喵喵",
    locale: "zh_TW",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-TW">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {/* Load after hydration so AdSense's injected scripts don't disrupt it. */}
        <Script
          id="google-adsense"
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2367606842074628"
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
        {children}
        <footer className="mt-12 border-t border-zinc-200 px-6 py-6 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          <div className="mb-2">Luna 的其他作品：<a href="https://koi.vividcats.org/" className="hover:underline">集集王</a> · <a href="https://meme.vividcats.org/" className="hover:underline">梗圖喵喵</a> · <a href="https://novel.vividcats.org/" className="hover:underline">唱秋小說</a> · <a href="https://jobs.vividcats.org/" className="hover:underline">Job Radar</a> · <a href="https://play.vividcats.org/" className="hover:underline">Playroom</a> · <a href="https://typhoon.vividcats.org/" className="hover:underline">貓颱風</a></div>
          <Link href="/privacy" className="hover:underline">
            隱私權政策
          </Link>
        </footer>
      </body>
    </html>
  );
}
