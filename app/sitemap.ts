import type { MetadataRoute } from "next";

export const revalidate = 3600;

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.meme.vividcats.org/api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://meme.vividcats.org";
  const staticPages: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/topics/beauty`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/topics/ai`, changeFrequency: "weekly", priority: 0.8 },
  ];
  try {
    const first = await fetch(`${API_BASE_URL}/memes?page=1&pageSize=50`).then((r) => r.json());
    const pages = [first];
    if (first.totalPages > 1) {
      pages.push(
        ...(await Promise.all(
          Array.from({ length: first.totalPages - 1 }, (_, i) =>
            fetch(`${API_BASE_URL}/memes?page=${i + 2}&pageSize=50`).then((r) => r.json()),
          ),
        )),
      );
    }
    const memes = pages.flatMap((p) => p.data).map((m: { id: number; createdAt: string }) => ({
      url: `${base}/${m.id}`,
      lastModified: m.createdAt,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    }));
    return [...staticPages, ...memes];
  } catch {
    return staticPages;
  }
}
