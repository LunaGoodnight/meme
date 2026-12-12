import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "AI 正妹專欄 · 梗圖喵喵",
  description: "每天更新的 AI 正妹圖：咖啡廳、夜市、海邊、書店，全部 AI 生成、合法使用。",
};

interface Meme {
  id: number;
  imageUrl: string;
  createdAt: string;
  keywords: string[];
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.meme.vividcats.org/api";

async function getBeautyMemes(): Promise<Meme[]> {
  const first = await fetch(`${API_BASE_URL}/memes?page=1&pageSize=50`, {
    next: { revalidate: 300 },
  }).then((r) => r.json());
  const pages = [first];
  if (first.totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: first.totalPages - 1 }, (_, i) =>
        fetch(`${API_BASE_URL}/memes?page=${i + 2}&pageSize=50`, {
          next: { revalidate: 300 },
        }).then((r) => r.json()),
      ),
    );
    pages.push(...rest);
  }
  return pages
    .flatMap((p) => p.data as Meme[])
    .filter((m) => m.keywords?.includes("正妹專欄"));
}

export default async function BeautyTopic() {
  const memes = await getBeautyMemes();
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <nav className="mb-4 text-sm text-zinc-500">
        <Link href="/" className="hover:underline">← 回首頁</Link>
      </nav>
      <h1 className="text-3xl font-bold">AI 正妹專欄</h1>
      <p className="mt-2 text-zinc-500">
        全部 AI 生成、每天更新，沒有真人肖像、沒有版權問題。點圖看大圖。
      </p>
      <div className="mt-6 columns-2 gap-4 md:columns-3 lg:columns-4 [&>*]:mb-4">
        {memes.map((meme) => (
          <Link key={meme.id} href={`/${meme.id}`} className="block break-inside-avoid overflow-hidden rounded-xl shadow hover:shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={meme.imageUrl} alt={meme.keywords.join(" ")} loading="lazy" className="w-full" />
            <div className="flex flex-wrap gap-1 bg-white p-3 dark:bg-zinc-900">
              {meme.keywords.map((k) => (
                <span key={k} className="rounded-full bg-pink-100 px-2 py-0.5 text-xs text-pink-800">#{k}</span>
              ))}
            </div>
          </Link>
        ))}
      </div>
      {memes.length === 0 && <p className="mt-10 text-zinc-500">還沒有圖，明天再來。</p>}
    </main>
  );
}
