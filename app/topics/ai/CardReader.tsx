"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import cards from "./cards.json";
import styles from "./reader.module.css";

const AI_CARDS_BASE = "https://cute33.sgp1.digitaloceanspaces.com/ai-cards";

function subscribe(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

function currentCard() {
  const match = /^#(\d{1,3})$/.exec(window.location.hash);
  const number = match ? Number(match[1]) : 1;
  return number >= 1 && number <= cards.length ? number : 1;
}

function goTo(number: number) {
  const wrapped = (number - 1 + cards.length) % cards.length + 1;
  window.location.replace("#" + wrapped);
}

function preview(number: number) {
  return AI_CARDS_BASE + "/" + String(number).padStart(3, "0") + ".webp";
}

export function CardReader() {
  const number = useSyncExternalStore(subscribe, currentCard, () => 1);
  const [title, caption] = cards[number - 1];
  const id = String(number).padStart(3, "0");
  const original = AI_CARDS_BASE + "/originals/" + id + ".png";

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
      if (event.target instanceof HTMLElement && event.target.closest("select, input, textarea, [contenteditable=true]")) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        goTo(currentCard() + (event.key === "ArrowLeft" ? -1 : 1));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const next = new Image();
    next.src = preview(number % cards.length + 1);
  }, [number]);

  return (
    <main className={styles.reader}>
      <header className={styles.header}>
        <Link className={styles.home} href="/">← 梗圖喵喵</Link>
        <h1>AI 貓咪圖鑑</h1>
        <span className={styles.count}>{cards.length} 張圖卡</span>
      </header>
      <section className={styles.viewer} aria-label="AI 圖卡">
        <a href={original} className={styles.art} aria-label={"開啟原圖 · " + title}>
          {/* A full-resolution PNG is available on click. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview(number)} width="1254" height="1254" alt={title + ". " + caption} />
        </a>
        <nav className={styles.controls} aria-label="圖卡導覽">
          <button type="button" onClick={() => goTo(number - 1)} aria-label="上一張" title="上一張 (←)">←</button>
          <select aria-label="選擇圖卡" value={number} onChange={(event) => goTo(Number(event.target.value))}>
            {cards.map(([name], index) => (
              <option key={name} value={index + 1}>{String(index + 1).padStart(3, "0")} · {name}</option>
            ))}
          </select>
          <button type="button" onClick={() => goTo(number + 1)} aria-label="下一張" title="下一張 (→)">→</button>
        </nav>
        <span className="sr-only" role="status" aria-live="polite">{number} / {cards.length} · {title}</span>
      </section>
    </main>
  );
}
