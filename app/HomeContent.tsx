"use client";

import { useState } from "react";
import Link from "next/link";
import { MemeUploader } from "@/app/UploadImage";
import { MemeDisplay } from "@/app/MemeDisplay";

export const HomeContent = () => {
  // Bumped after a batch upload so the gallery remounts and reloads from page 1
  const [galleryKey, setGalleryKey] = useState(0);

  return (
    <div>
      <nav aria-label="主題分類" className="mx-auto flex max-w-4xl items-center gap-3 px-6 pt-5">
        <span className="text-sm text-zinc-500">主題分類</span>
        <Link href="/topics/ai" className="rounded-full bg-teal-100 px-4 py-2 font-semibold text-teal-950 hover:bg-teal-200">
          AI 貓咪圖鑑 →
        </Link>
        <Link href="/topics/beauty" className="rounded-full bg-pink-100 px-4 py-2 font-semibold text-pink-950 hover:bg-pink-200">
          AI 正妹專欄 →
        </Link>
      </nav>
      <div className="">
        <MemeUploader onBatchComplete={() => setGalleryKey((key) => key + 1)} />
      </div>
      <div className="lg:p-20 ">
        <MemeDisplay key={galleryKey} />
      </div>
    </div>
  );
};
