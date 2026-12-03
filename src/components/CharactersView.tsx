"use client";

import { ArrowLeft, Bot, MessageCircle, Star } from "lucide-react";
import { useApp, PageHeader } from "./AppShell";
import { CHARACTERS, SCENES_BY_LEVEL } from "@/lib/content/characters";
import { Btn, Card, Es, Progress, SectionTitle, cn } from "./ui";

const LEVEL_TONE: Record<string, string> = {
  A1: "bg-mint-soft text-mint-ink",
  A2: "bg-ocean-soft text-ocean-ink",
  B1: "bg-brand-soft text-brand-ink",
  B2: "bg-plum-soft text-plum-ink",
};

export function Stars({ n, size = 14 }: { n: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3].map((i) => (
        <Star
          key={i}
          size={size}
          className={i <= n ? "text-sun-dark" : "text-sand"}
          fill={i <= n ? "currentColor" : "none"}
        />
      ))}
    </span>
  );
}

export default function CharactersView() {
  const { state, go, startChat } = useApp();
  const missionsDone = SCENES_BY_LEVEL.filter(
    ({ character, scene }) => (state.characters[character.id]?.scenes[scene.id] ?? 0) > 0,
  ).length;
  const met = Object.keys(state.characters).length;

  return (
    <div>
      <PageHeader
        title="المحادثة"
        subtitle="تحدث مع شخصيات إسبانية، أنجز مهام، ودرّب نطقك"
        icon={<span className="text-3xl">🗣️</span>}
      />

      {/* المساعد الذكي */}
      <button
        type="button"
        onClick={() => go("assistant")}
        className="card mb-4 flex w-full items-center gap-3 border-brand/40 bg-brand-soft/60 p-4 text-start transition hover:-translate-y-0.5"
      >
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand text-white">
          <Bot size={30} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-extrabold">المساعد الذكي</div>
          <div className="text-sm text-muted">
            اسأل عن ترجمة كلمة، شرح قاعدة، تصريف فعل، الوقت أو الأعداد
          </div>
        </div>
        <ArrowLeft size={20} className="shrink-0 text-muted" />
      </button>

      {/* التقدم */}
      <Card className="mb-6">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-2xl bg-paper p-3">
            <div className="text-2xl font-extrabold text-brand-ink">
              {missionsDone}/{SCENES_BY_LEVEL.length}
            </div>
            <div className="text-xs font-bold text-muted">مهمة منجزة</div>
          </div>
          <div className="rounded-2xl bg-paper p-3">
            <div className="text-2xl font-extrabold text-ocean-ink">
              {met}/{CHARACTERS.length}
            </div>
            <div className="text-xs font-bold text-muted">شخصيات</div>
          </div>
          <div className="rounded-2xl bg-paper p-3">
            <div className="text-2xl font-extrabold text-mint-ink">{state.chatTurns}</div>
            <div className="text-xs font-bold text-muted">رسالة</div>
          </div>
        </div>
        <Progress
          value={(missionsDone / SCENES_BY_LEVEL.length) * 100}
          className="mt-3 h-2.5"
          color="bg-brand"
        />
        <p className="mt-2 text-xs font-bold text-muted">
          {state.aiAvailable
            ? "🤖 الذكاء الاصطناعي متصل: الشخصيات ترد عليك بحرية وتصصح أخطاءك."
            : "🤖 وضع التدريب المحلي: الشخصيات ترد بقواعد ذكية وتصحح أخطاءك الشائعة بدون إنترنت."}
        </p>
      </Card>

      {/* الشخصيات */}
      <SectionTitle>تحدث مع شخصية</SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2">
        {CHARACTERS.map((c) => {
          const prog = state.characters[c.id];
          return (
            <Card key={c.id} className="flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-paper text-4xl">
                  {c.avatar}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-lg font-extrabold">{c.name}</span>
                    <span>{c.flag}</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-extrabold",
                        LEVEL_TONE[c.level],
                      )}
                    >
                      {c.level}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-muted">{c.role}</div>
                  <div className="text-xs text-muted">
                    {c.city} · {prog ? `${prog.messages} رسالة` : "لم تتحدث بعد"}
                  </div>
                </div>
              </div>
              <p className="text-sm text-muted">{c.bio}</p>
              <div className="flex flex-wrap gap-1.5">
                {c.topics.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-paper px-2.5 py-0.5 text-xs font-bold text-muted"
                  >
                    {t}
                  </span>
                ))}
              </div>
              <div className="space-y-2">
                {c.scenes.map((sc) => {
                  const stars = prog?.scenes[sc.id] ?? 0;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => startChat(c.id, sc.id)}
                      className="flex w-full items-center gap-2.5 rounded-2xl border-2 border-sand bg-paper px-3 py-2 text-start transition hover:border-brand/40"
                    >
                      <span className="text-xl">{sc.icon}</span>
                      <span className="min-w-0 flex-1">
                        <Es className="block text-sm font-extrabold leading-tight">{sc.title}</Es>
                        <span className="block text-xs font-bold text-muted">
                          {sc.titleAr} · {sc.goals.length} أهداف · {sc.level}
                        </span>
                      </span>
                      {stars > 0 ? <Stars n={stars} /> : null}
                    </button>
                  );
                })}
              </div>
              <Btn className="mt-auto w-full" onClick={() => startChat(c.id)}>
                <MessageCircle size={18} /> محادثة حرة
              </Btn>
            </Card>
          );
        })}
      </div>

      {/* سيناريوهات سريعة */}
      <Card className="mt-6 flex items-center gap-3">
        <span className="text-3xl">⚡</span>
        <div className="min-w-0 flex-1">
          <div className="font-extrabold">السيناريوهات السريعة</div>
          <div className="text-sm text-muted">4 مواقف قصيرة باختيار الرد المناسب</div>
        </div>
        <Btn variant="soft" size="sm" onClick={() => go("chat")}>
          ابدأ
        </Btn>
      </Card>
    </div>
  );
}
