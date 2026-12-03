"use client";

import { useMemo, useState } from "react";
import { Star } from "lucide-react";
import { useApp, PageHeader } from "./AppShell";
import { ITEM_BY_KEY } from "@/lib/content";
import { VERBS, type VerbTag } from "@/lib/content/verbs";
import { normAr, normEs } from "@/lib/normalize";
import { boxLabel } from "@/lib/srs";
import { AudioBtn, Chip, Es, cn } from "./ui";

type Row = {
  key: string;
  es: string;
  ar: string;
  gender?: string;
  note?: string;
  sub: string;
  verb?: boolean;
  tag?: VerbTag;
};

const TAG_LABEL: Record<VerbTag, string> = {
  regular: "فعل منتظم",
  stem: "تغيير الجذر",
  irregular: "فعل غير منتظم",
};

export default function DictionaryView() {
  const { state, day, api, toast } = useApp();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"all" | "w" | "p" | "v" | "saved">("all");
  const items = useMemo(() => Object.values(ITEM_BY_KEY), []);

  const results = useMemo(() => {
    const nq = q.trim();
    const match = (es: string, ar: string) =>
      !nq || normEs(es).includes(normEs(nq)) || normAr(ar).includes(normAr(nq));
    const list: Row[] = [];
    const saved = new Set(state.savedKeys);
    if (kind !== "v") {
      for (const it of items) {
        if (it.kind === "f") continue;
        if ((kind === "w" || kind === "p") && it.kind !== kind) continue;
        if (kind === "saved" && !saved.has(it.key)) continue;
        if (match(it.es, it.ar)) {
          list.push({
            key: it.key,
            es: it.es,
            ar: it.ar,
            gender: it.gender,
            note: it.note,
            sub: it.lessonTitle,
          });
        }
      }
    }
    if (kind === "all" || kind === "v") {
      for (const v of VERBS) {
        if (match(v.inf, v.ar)) {
          list.push({ key: `v:${v.inf}`, es: v.inf, ar: v.ar, sub: "مدرّب الأفعال", verb: true, tag: v.tag });
        }
      }
    }
    return list.slice(0, 90);
  }, [q, kind, items, state.savedKeys]);

  return (
    <div>
      <PageHeader
        title="القاموس"
        subtitle="كل كلمات وجمل المنهج مع النطق"
        icon={<span className="text-3xl">🔤</span>}
      />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="ابحث بالعربية أو الإسبانية..."
        className="w-full rounded-2xl border-2 border-sand bg-surface px-4 py-3 font-bold outline-none focus:border-brand"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        {(
          [
            ["all", "الكل"],
            ["w", "كلمات"],
            ["p", "جمل"],
            ["v", "أفعال"],
            ["saved", "⭐ دفتري"],
          ] as const
        ).map(([id, label]) => (
          <Chip key={id} active={kind === id} onClick={() => setKind(id)}>
            {label}
          </Chip>
        ))}
        <span className="ms-auto self-center text-xs font-bold text-muted">{results.length} نتيجة</span>
      </div>

      <div className="mt-4 space-y-2">
        {results.map((r) => {
          const card = state.cards[r.key];
          return (
            <div
              key={r.key}
              className="flex items-center gap-3 rounded-2xl border-2 border-sand bg-surface px-3 py-2.5"
            >
              <AudioBtn text={r.es} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Es className="text-lg font-extrabold">{r.es}</Es>
                  {r.gender ? (
                    <span
                      className={cn(
                        "rounded-full px-1.5 text-[10px] font-extrabold",
                        r.gender === "m"
                          ? "bg-ocean-soft text-ocean-ink"
                          : "bg-rose-soft text-rose-ink",
                      )}
                    >
                      {r.gender === "m" ? "مذكر" : "مؤنث"}
                    </span>
                  ) : null}
                  {r.verb && r.tag ? (
                    <span
                      className={cn(
                        "rounded-full px-2 text-[10px] font-extrabold",
                        r.tag === "regular"
                          ? "bg-mint-soft text-mint-ink"
                          : r.tag === "stem"
                            ? "bg-sun-soft text-sun-ink"
                            : "bg-coral-soft text-coral-ink",
                      )}
                    >
                      {TAG_LABEL[r.tag]}
                    </span>
                  ) : null}
                </div>
                <div className="font-bold text-muted">{r.ar}</div>
                {r.note ? <div className="text-[11px] font-bold text-tango-ink">{r.note}</div> : null}
              </div>
              {!r.verb ? (
                <button
                  type="button"
                  aria-label="حفظ في دفتر الكلمات"
                  onClick={() => {
                    void api("/api/words", { key: r.key, day })
                      .then((res) =>
                        toast(
                          (res as { saved?: boolean }).saved ? "أُضيفت إلى دفتر الكلمات ⭐" : "أُزيلت من دفتر الكلمات",
                          "ok",
                        ),
                      )
                      .catch((e: Error) => toast(e.message, "err"));
                  }}
                  className={cn(
                    "shrink-0 rounded-full p-1.5 transition hover:bg-sun-soft",
                    state.savedKeys.includes(r.key) ? "text-sun-dark" : "text-muted",
                  )}
                >
                  <Star
                    size={20}
                    fill={state.savedKeys.includes(r.key) ? "currentColor" : "none"}
                  />
                </button>
              ) : null}
              <div className="shrink-0 text-end">
                <div className="text-[11px] font-bold text-muted">{r.sub}</div>
                {card ? (
                  <div className="text-[11px] font-extrabold text-brand-ink">{boxLabel(card.box)}</div>
                ) : null}
              </div>
            </div>
          );
        })}
        {results.length === 0 ? (
          <div className="card p-6 text-center text-muted">لا توجد نتائج مطابقة. جرّب كلمة أخرى.</div>
        ) : null}
      </div>
    </div>
  );
}
