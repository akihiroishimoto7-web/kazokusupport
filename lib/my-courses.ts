"use client";
import { useCallback, useEffect, useState } from "react";

/**
 * 自分だけのコース図鑑：走ってみたい・走ったことがある・お気に入り。
 * この端末のブラウザ（localStorage）にだけ保存する。サーバーには送らない。
 * マイシューズ・記録ノート（別のキー）とは混ぜない。
 */
export const MY_COURSES_KEY = "rlh:my-courses:v1";
export type ListId = "want" | "done" | "fav";
export type MyCourses = { v: 1; want: string[]; done: string[]; fav: string[]; updatedAt: string | null };

export const LISTS: { id: ListId; label: string; on: string }[] = [
  { id: "want", label: "走ってみたい", on: "走ってみたい" },
  { id: "done", label: "走ったことがある", on: "走ったことがある" },
  { id: "fav", label: "お気に入り", on: "お気に入り" },
];

const EMPTY: MyCourses = { v: 1, want: [], done: [], fav: [], updatedAt: null };
const EVENT = "rlh:my-courses";

/** 読み込んだデータを確かめて、正しい形にそろえる（壊れたデータで画面を壊さない） */
export function normalize(x: unknown, known?: Set<string>): MyCourses | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const list = (k: ListId) =>
    Array.isArray(o[k]) ? [...new Set((o[k] as unknown[]).filter((s): s is string => typeof s === "string" && (!known || known.has(s))))] : [];
  return { v: 1, want: list("want"), done: list("done"), fav: list("fav"), updatedAt: typeof o.updatedAt === "string" ? o.updatedAt : null };
}

function read(): MyCourses {
  try {
    const raw = localStorage.getItem(MY_COURSES_KEY);
    return (raw && normalize(JSON.parse(raw))) || EMPTY;
  } catch {
    return EMPTY;
  }
}

function write(d: MyCourses) {
  try {
    localStorage.setItem(MY_COURSES_KEY, JSON.stringify({ ...d, updatedAt: new Date().toISOString() }));
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    return false;
  }
}

export function useMyCourses() {
  const [data, setData] = useState<MyCourses>(EMPTY);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => setData(read());
    sync();
    setReady(true);
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const toggle = useCallback((list: ListId, slug: string) => {
    const d = read();
    const has = d[list].includes(slug);
    write({ ...d, [list]: has ? d[list].filter((s) => s !== slug) : [...d[list], slug] });
  }, []);
  const replace = useCallback((d: MyCourses) => write(d), []);
  return { data, ready, toggle, replace };
}
