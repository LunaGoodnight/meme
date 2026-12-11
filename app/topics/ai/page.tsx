import type { Metadata } from "next";
import { CardReader } from "./CardReader";

export const metadata: Metadata = {
  title: "AI 貓咪圖鑑 · 梗圖喵喵",
  description: "一張圖、一隻貓，認識一個 AI 概念。",
};

export default function AITopic() {
  return <CardReader />;
}
