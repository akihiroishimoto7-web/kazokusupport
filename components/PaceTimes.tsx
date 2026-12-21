"use client";
import { useState } from "react";
import { TABLE_PACES, WALK_PACE, formatMinutes, minutesFor, parsePace } from "@/lib/course-plan";

/**
 * ペース別の所要時間。距離 × ペース ＋ 上り10mごとに1分（lib/course-plan.ts と同じ計算）。
 * 片道・往復・周回で「何の時間か」を書き分ける。
 */
export function PaceTimes({ km, gainM, kind }: { km: number; gainM: number; kind: "loop" | "out-and-back" | "one-way" }) {
  const [input, setInput] = useState("");
  const pace = parsePace(input);
  const what = kind === "loop" ? "1周" : kind === "out-and-back" ? "往復（行って戻るまで）" : "片道（帰りの時間は含みません）";
  const rows: [string, number][] = [...TABLE_PACES.map((p) => [`${p}分/km`, p] as [string, number]), ["ウォーキング（12分/km）", WALK_PACE]];
  return (
    <div className="pt">
      <p className="pt__what">
        {km.toFixed(1)}km・{what}
      </p>
      <table className="pt__table">
        <caption className="sr-only">ペース別の所要時間</caption>
        <tbody>
          {rows.map(([label, p]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td className="num">約{formatMinutes(minutesFor(km, p, gainM))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <label className="pt__custom">
        自分のペースで
        <input type="text" inputMode="decimal" placeholder="6:30" value={input} onChange={(e) => setInput(e.target.value)} aria-describedby="pt-help" />
        分/km
        <output className="num">{pace ? `→ 約${formatMinutes(minutesFor(km, pace, gainM))}` : ""}</output>
      </label>
      <p className="pt__help" id="pt-help">
        「6:30」「7」のように入れてください。所要時間は、距離 × ペースに、上り10mごとに1分（上り{gainM}m）を足した目安です。信号や休憩の時間は含みません。
      </p>
    </div>
  );
}
