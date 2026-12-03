"use client";

import { useApp, PageHeader } from "./AppShell";
import { Card, cn } from "./ui";

const MEDALS = ["🥇", "🥈", "🥉"];

export default function LeaderboardView() {
  const { state } = useApp();
  const rows = state.leaderboard;
  const me = rows.find((r) => r.isMe);
  const max = Math.max(1, ...rows.map((r) => r.xp));
  return (
    <div>
      <PageHeader
        title="المتصدرون"
        subtitle="الأكثر نقاطاً خلال آخر 7 أيام"
        icon={<span className="text-3xl">🏆</span>}
      />
      {me ? (
        <Card className="mb-4 flex items-center gap-3 border-brand/40 bg-brand-soft/60">
          <span className="text-3xl">{me.avatar}</span>
          <div className="min-w-0 flex-1">
            <div className="font-extrabold">ترتيبك هذا الأسبوع: <span dir="ltr">#{rows.indexOf(me) + 1}</span></div>
            <div className="text-sm text-muted">{me.xp} XP — أكمل درساً واحداً كل يوم لتتقدّم</div>
          </div>
        </Card>
      ) : null}
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div
            key={r.id}
            className={cn(
              "flex items-center gap-3 rounded-2xl border-2 px-3 py-2.5",
              r.isMe ? "border-brand bg-brand-soft" : "border-sand bg-surface",
            )}
          >
            <div className="w-8 text-center text-lg font-extrabold">{MEDALS[i] ?? i + 1}</div>
            <span className="text-2xl">{r.avatar}</span>
            <div className="min-w-0 flex-1">
              <div className="font-extrabold">
                {r.name}
                {r.isMe ? <span className="ms-1.5 text-xs text-brand-ink">(أنت)</span> : null}
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-sand">
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${(r.xp / max) * 100}%` }}
                />
              </div>
            </div>
            <div className="shrink-0 text-end font-extrabold text-brand-ink">{r.xp} XP</div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-center text-xs font-bold text-muted">
        المتنافسون الآخرون في هذه اللوحة بيانات تجريبية للعرض.
      </p>
    </div>
  );
}
