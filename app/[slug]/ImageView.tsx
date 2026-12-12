"use client";

import { Meme, isVideoUrl } from "@/app/meme";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export const ImageView = ({
  posts,
  prevId,
  nextId,
}: {
  posts: Meme;
  prevId: number | null;
  nextId: number | null;
}) => {
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  const onBackHome = () => {
    router.push("/");
  };

  const onCopyImageUrl = () => {
    void navigator.clipboard.writeText(posts.imageUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "ArrowLeft" && prevId != null) {
        event.preventDefault();
        router.push(`/${prevId}`);
      } else if (event.key === "ArrowRight" && nextId != null) {
        event.preventDefault();
        router.push(`/${nextId}`);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [nextId, prevId, router]);

  const navButtonClass =
    "flex-1 min-h-12 p-4 text-center bg-indigo-500 text-amber-50 hover:bg-indigo-600";

  return (
    <div className="flex flex-col p-4 gap-6">
      <div>
        <button
          onClick={onBackHome}
          className="bg-indigo-500 text-amber-50 p-4 "
        >
          回首頁
        </button>
      </div>
      <div className="flex justify-center items-top">
        {isVideoUrl(posts.imageUrl) ? (
          <video
            className="w-full lg:w-2/5 md:3/4"
            src={posts.imageUrl}
            controls
            playsInline
            preload="metadata"
          />
        ) : (
          <img className="w-full lg:w-2/5 md:3/4" src={posts.imageUrl} alt="" />
        )}
      </div>
      <nav
        aria-label="上一張與下一張"
        className="flex justify-center gap-3 w-full lg:w-2/5 md:w-3/4 mx-auto"
      >
        {prevId != null ? (
          <Link
            href={`/${prevId}`}
            rel="prev"
            className={navButtonClass}
          >
            ← 上一張
          </Link>
        ) : (
          <span
            className={`${navButtonClass} opacity-40 pointer-events-none`}
            aria-disabled="true"
          >
            ← 上一張
          </span>
        )}
        {nextId != null ? (
          <Link
            href={`/${nextId}`}
            rel="next"
            className={navButtonClass}
          >
            下一張 →
          </Link>
        ) : (
          <span
            className={`${navButtonClass} opacity-40 pointer-events-none`}
            aria-disabled="true"
          >
            下一張 →
          </span>
        )}
      </nav>
      <div className="flex flex-wrap justify-center gap-2">
        {[
          ["分享到 LINE", `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(`https://meme.vividcats.org/${posts.id}`)}`],
          ["分享到 Facebook", `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`https://meme.vividcats.org/${posts.id}`)}`],
          ["分享到 Threads", `https://www.threads.net/intent/post?text=${encodeURIComponent(`${(posts.keywords || []).join(" ")} https://meme.vividcats.org/${posts.id}`)}`],
          ["分享到 X", `https://twitter.com/intent/tweet?url=${encodeURIComponent(`https://meme.vividcats.org/${posts.id}`)}&text=${encodeURIComponent((posts.keywords || []).join(" "))}`],
        ].map(([label, href]) => (
          <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="rounded bg-zinc-800 p-4 text-white hover:bg-zinc-600">
            {label}
          </a>
        ))}
      </div>
      <div className="flex justify-center">
        <button
          onClick={onCopyImageUrl}
          className={`p-4 rounded transition-all ${
            copied
              ? "bg-blue-500 text-white"
              : "bg-green-500 text-white hover:bg-green-600"
          }`}
        >
          {copied ? "✓ 已複製" : "複製檔案網址"}
        </button>
      </div>
    </div>
  );
};
