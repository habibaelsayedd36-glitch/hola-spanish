"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  BookOpen,
  KeyRound,
  BookText,
  Target,
  Flame,
  Gem,
  Globe,
  GraduationCap,
  Home,
  Layers,
  MessageCircle,
  Moon,
  MoreHorizontal,
  PenLine,
  Repeat,
  Sun,
  Sparkles,
  Trophy,
  User,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { AppState } from "@/lib/types";
import { dayStr } from "@/lib/dates";
import {
  saveSettings,
  setVoiceVariant,
  settingsServerSnapshot,
  settingsSnapshot,
  subscribeSettings,
  type Settings,
} from "@/lib/audio";
import {
  getServerTheme,
  getTheme,
  setTheme,
  subscribeTheme,
  type Theme,
} from "@/lib/theme";
import { ACHIEVEMENT_BY_ID } from "@/lib/content/achievements";
import { Mascot } from "./Mascot";
import { Btn, Modal, ModalHeader, Ring, Skeleton, cn } from "./ui";
import PathView from "./PathView";
import LessonPlayer from "./LessonPlayer";
import ReviewView from "./ReviewView";
import VerbView from "./VerbView";
import StoriesView from "./StoriesView";
import StoryReader from "./StoryReader";
import ChatView from "./ChatView";
import CharactersView from "./CharactersView";
import CharacterChat from "./CharacterChat";
import AssistantView from "./AssistantView";
import DictionaryView from "./DictionaryView";
import LeaderboardView from "./LeaderboardView";
import ProfileView from "./ProfileView";
import PlacementView from "./PlacementView";
import GrammarView from "./GrammarView";
import WritingView from "./WritingView";
import VariantsView from "./VariantsView";
import LearningPlanView from "./LearningPlanView";
import EscapeRoom from "./EscapeRoom";
import HomeDashboard from "./HomeDashboard";
import PersonalLearningStudio from "./PersonalLearningStudio";

export type View =
  | "path"
  | "curriculum"
  | "escape"
  | "studio"
  | "lesson"
  | "review"
  | "verbs"
  | "stories"
  | "story"
  | "chat"
  | "dictionary"
  | "leaderboard"
  | "profile"
  | "placement"
  | "grammar"
  | "grammar-topic"
  | "writing"
  | "variants"
  | "characters"
  | "character-chat"
  | "assistant"
  | "plan"
;

type Toast = { id: number; text: string; tone: "ok" | "err" | "info"; icon?: string };

type Ctx = {
  state: AppState;
  day: string;
  api: <T = Record<string, unknown>>(
    path: string,
    body?: unknown,
    method?: "POST" | "PATCH",
  ) => Promise<T>;
  refresh: () => Promise<void>;
  view: View;
  param: string | null;
  go: (view: View, param?: string | null) => void;
  startLesson: (lessonId: string, practice?: boolean, exam?: boolean) => void;
  startChat: (characterId: string, sceneId?: string) => void;
  toast: (text: string, tone?: Toast["tone"], icon?: string) => void;
  settings: Settings;
  updateSettings: (next: Settings) => void;
  theme: Theme;
  toggleTheme: () => void;
  offline: boolean;
};

const AppCtx = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp must be used inside AppShell");
  return c;
}

const NAV: { id: View; label: string; icon: LucideIcon; mobile?: boolean; more?: boolean }[] = [
  { id: "path", label: "رحلتي", icon: Sparkles, mobile: true },
  { id: "characters", label: "اتكلمي", icon: MessageCircle, mobile: true },
  { id: "review", label: "تدرّبي", icon: Layers, mobile: true },
  { id: "studio", label: "اكتشفي", icon: Globe, mobile: true },
  { id: "profile", label: "أنا", icon: User, mobile: true },
  { id: "curriculum", label: "خريطة التعلّم", icon: GraduationCap },
  { id: "escape", label: "المغامرات", icon: KeyRound },
  { id: "stories", label: "قصص تفاعلية", icon: BookOpen },
  { id: "grammar", label: "مختبر القواعد", icon: BookText },
  { id: "verbs", label: "مدرّب الأفعال", icon: Repeat },
  { id: "writing", label: "ورشة الكتابة", icon: PenLine },
  { id: "dictionary", label: "بنك الكلمات", icon: BookText },
  { id: "plan", label: "خطتي", icon: Target },
  { id: "variants", label: "اللهجات", icon: Globe },
  { id: "leaderboard", label: "لوحة الأبطال", icon: Trophy },
];

const NAV_GROUPS = [
  { title: "مساحة التعلّم", ids: ["path", "curriculum", "studio"] },
  { title: "تحدّي مهاراتك", ids: ["characters", "review", "escape", "stories"] },
  { title: "أدوات اللغة", ids: ["grammar", "verbs", "writing", "dictionary", "variants"] },
  { title: "رحلتك", ids: ["plan", "leaderboard", "profile"] },
] as const;

const STATE_CACHE = "hola_state_cache";

function cacheState(state: AppState): void {
  try {
    window.localStorage.setItem(STATE_CACHE, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export default function AppShell({ initialState }: { initialState: AppState | null }) {
  const [state, setState] = useState<AppState | null>(initialState);
  const [loading, setLoading] = useState(!initialState);
  const [failed, setFailed] = useState(false);
  const [offline, setOffline] = useState(false);
  const [view, setView] = useState<View>("path");
  const [param, setParam] = useState<string | null>(null);
  const [practice, setPractice] = useState(false);
  const [exam, setExam] = useState(false);
  const [chatScene, setChatScene] = useState<string | undefined>(undefined);
  const [day, setDay] = useState(() => dayStr());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [moreOpen, setMoreOpen] = useState(false);
  const settings = useSyncExternalStore(
    subscribeSettings,
    settingsSnapshot,
    settingsServerSnapshot,
  );
  const theme = useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);

  const toast = useCallback((text: string, tone: Toast["tone"] = "info", icon?: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, text, tone, icon }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4200);
  }, []);

  const announce = useCallback(
    (ids: string[]) => {
      for (const id of ids) {
        const a = ACHIEVEMENT_BY_ID[id];
        if (a) toast(`إنجاز جديد: ${a.title}`, "ok", a.icon);
      }
    },
    [toast],
  );

  const applyState = useCallback((next: AppState) => {
    setState(next);
    setFailed(false);
    setOffline(false);
    cacheState(next);
  }, []);

  const refresh = useCallback(async () => {
    const d = dayStr();
    try {
      const res = await fetch(`/api/me?day=${d}`, { cache: "no-store" });
      const json = (await res.json()) as { state?: AppState };
      if (json.state) {
        setDay(d);
        applyState(json.state);
      } else setFailed(true);
    } catch {
      setFailed(true);
      setOffline(false);
    } finally {
      setLoading(false);
    }
  }, [applyState]);

  useEffect(() => {
    const d = dayStr();
    fetch(`/api/me?day=${d}`, { cache: "no-store" })
      .then((res) => res.json() as Promise<{ state?: AppState }>)
      .then((json) => {
        if (json.state) {
          setDay(d);
          applyState(json.state);
        } else setFailed(true);
      })
      .catch(() => {
        setFailed(true);
        setOffline(false);
      })
      .finally(() => setLoading(false));
  }, [applyState]);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  useEffect(() => {
    setVoiceVariant(state?.profile.variant === "latam" ? "latam" : "es");
  }, [state?.profile.variant]);

  const api = useCallback(
    async <T,>(path: string, body?: unknown, method: "POST" | "PATCH" = "POST"): Promise<T> => {
      const res = await fetch(path, {
        method: body === undefined ? "GET" : method,
        headers: body === undefined ? undefined : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: "no-store",
      });
      const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) throw new Error((json.error as string) || "حدث خطأ غير متوقع");
      if (json.state) applyState(json.state as AppState);
      if (Array.isArray(json.newAchievements) && json.newAchievements.length) {
        announce(json.newAchievements as string[]);
      }
      return json as T;
    },
    [announce, applyState],
  );

  const go = useCallback((next: View, nextParam: string | null = null) => {
    setView(next);
    setParam(nextParam);
    setMoreOpen(false);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const startLesson = useCallback(
    (lessonId: string, isPractice = false, isExam = false) => {
      setPractice(isPractice);
      setExam(isExam);
      go("lesson", lessonId);
    },
    [go],
  );

  const startChat = useCallback(
    (characterId: string, sceneId?: string) => {
      setChatScene(sceneId);
      go("character-chat", characterId);
    },
    [go],
  );

  const updateSettings = useCallback((next: Settings) => {
    saveSettings(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme]);

  const ctxValue: Ctx | null = state
    ? {
        state,
        day,
        api,
        refresh,
        view,
        param,
        go,
        startLesson,
        startChat,
        toast,
        settings,
        updateSettings,
        theme,
        toggleTheme,
        offline,
      }
    : null;

  if (!state) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center">
        {failed ? (
          <div className="card max-w-sm p-6 text-center">
            <Mascot mood="sad" size={110} className="mx-auto" />
            <h1 className="mt-2 text-xl font-extrabold">تعذّر الاتصال بالخادم</h1>
            <p className="mt-1 text-sm text-muted">تأكد من اتصالك ثم أعد المحاولة.</p>
            <Btn className="mt-4" onClick={() => void refresh()}>
              إعادة المحاولة
            </Btn>
          </div>
        ) : (
          <Skeleton />
        )}
      </div>
    );
  }

  const p = state.profile;
  const immersive =
    view === "lesson" ||
    view === "story" ||
    view === "placement" ||
    view === "grammar-topic" ||
    view === "character-chat";
  const activeNav: View =
    view === "story"
      ? "stories"
      : view === "grammar-topic"
        ? "grammar"
        : view === "chat" || view === "character-chat" || view === "assistant"
          ? "characters"
          : view;
  const dueCount = state.dueKeys.length;
  const moreActive = NAV.some((n) => n.more && n.id === activeNav);

  return (
    <AppCtx.Provider value={ctxValue as Ctx}>
      <div className="hola-shell duo-app min-h-dvh lg:flex">
        {/* مساحة التنقل الجديدة */}
        <aside className={cn("hola-sidebar no-print sticky top-0 hidden h-dvh w-[88px] shrink-0 flex-col items-center px-3 py-5", view !== "escape" && "lg:flex")}>
          <button type="button" onClick={() => go("path")} className="hola-brand-mark" aria-label="هولا - الرئيسية">
            <Mascot size={46} />
          </button>
          <nav className="hola-rail-nav mt-8 flex w-full flex-1 flex-col items-center gap-2 overflow-y-auto">
            {NAV.filter((item) => ["path","characters","review","studio","curriculum","escape","stories","grammar","verbs","writing","dictionary","plan","leaderboard","profile"].includes(item.id)).map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return <button key={item.id} type="button" title={item.label} aria-label={item.label} onClick={() => go(item.id)}
                className={cn("hola-rail-item", active && "active")}>
                <Icon size={21} strokeWidth={active ? 2.6 : 2} />
                <span>{item.label}</span>
                {item.id === "review" && dueCount > 0 ? <i>{dueCount}</i> : null}
              </button>;
            })}
          </nav>
          <div className="hola-rail-footer">
            <button type="button" onClick={toggleTheme} aria-label="تبديل المظهر">{theme === "dark" ? <Sun size={19}/> : <Moon size={19}/>}</button>
            <button type="button" onClick={() => go("profile")} aria-label="حسابي"><User size={19}/></button>
          </div>
        </aside>

        {view !== "escape" ? <header className="hola-mobile-header no-print sticky top-0 z-30 flex items-center justify-between lg:hidden">
          <button type="button" onClick={() => go("path")} className="flex items-center gap-2">
            <span className="hola-mobile-brand"><Mascot size={35}/></span>
            <span className="text-lg font-black">HOLA<span className="text-[#e9a93d]">.</span></span>
          </button>
          <div className="flex items-center gap-2">
            <span className="hola-mobile-stat"><Flame size={16}/>{p.streak}</span>
            <span className="hola-mobile-stat"><Gem size={16}/>{p.gems}</span>
            <button type="button" onClick={toggleTheme} className="hola-theme-toggle" aria-label="تبديل المظهر">{theme === "dark" ? <Sun size={17}/> : <Moon size={17}/>}</button>
          </div>
        </header> : null}

        {/* المحتوى */}
        <main
          className={cn(
            view === "escape" ? "hola-main relative min-h-[100dvh] w-full max-w-none flex-none overflow-y-auto overflow-x-hidden p-0" : "hola-main mx-auto w-full max-w-6xl flex-1 px-3 py-4 sm:px-6 lg:px-8 lg:py-8",
            immersive ? "hidden" : "pb-28 lg:pb-10",
          )}
        >
          {offline ? (
            <div className="mb-3 rounded-2xl border-2 border-sun-dark bg-sun-soft px-3.5 py-2 text-sm font-bold text-sun-ink">
              📡 وضع عدم الاتصال: تعرض آخر بيانات محفوظة. الدروس تحتاج اتصالاً بالإنترنت.
            </div>
          ) : null}
          {view === "path" ? <HomeDashboard /> : null}
          {view === "curriculum" ? <PathView /> : null}
          {view === "escape" ? <EscapeRoom /> : null}
          {view === "studio" ? <PersonalLearningStudio /> : null}
          {view === "grammar" ? <GrammarView /> : null}
          {view === "review" ? <ReviewView /> : null}
          {view === "verbs" ? <VerbView /> : null}
          {view === "stories" ? <StoriesView /> : null}
          {view === "characters" ? <CharactersView /> : null}
          {view === "chat" ? <ChatView /> : null}
          {view === "assistant" ? <AssistantView /> : null}
          {view === "writing" ? <WritingView /> : null}
          {view === "dictionary" ? <DictionaryView /> : null}
          {view === "variants" ? <VariantsView /> : null}
          {view === "leaderboard" ? <LeaderboardView /> : null}
          {view === "profile" ? <ProfileView /> : null}
          {view === "plan" ? <LearningPlanView /> : null}
        </main>

        {/* تنقّل سفلي جديد ومختصر */}
        {view !== "escape" ? <nav className="hola-mobile-nav no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 lg:hidden">
          {NAV.filter((n) => n.mobile).map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id || (item.id === "characters" && ["chat","assistant","character-chat"].includes(view)) || (item.id === "studio" && ["grammar","verbs","stories","writing","dictionary","variants","plan","leaderboard"].includes(view));
            return <button key={item.id} type="button" onClick={() => item.id === "studio" ? setMoreOpen(true) : go(item.id)} className={cn("hola-mobile-tab", (active || (item.id === "studio" && moreActive)) && "active")}>
              <span className="hola-mobile-tab-icon"><Icon size={20} strokeWidth={active ? 2.7 : 2}/></span>
              <span>{item.label}</span>
              {item.id === "review" && dueCount > 0 ? <i>{dueCount}</i> : null}
            </button>;
          })}
        </nav> : null}

        <Modal open={moreOpen} onClose={() => setMoreOpen(false)}>
          <ModalHeader title="كل مساحات هولا" onClose={() => setMoreOpen(false)} />
          <div className="space-y-5">
            {NAV_GROUPS.map((group) => (
              <section key={group.title}>
                <h3 className="mb-3 text-xs font-black tracking-wide text-muted">{group.title}</h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {group.ids.filter((id) => !["path","characters","review","studio","profile"].includes(id)).map((id) => {
                    const item = NAV.find((entry) => entry.id === id)!;
                    const Icon = item.icon;
                    return <button key={item.id} type="button" onClick={() => go(item.id)} className="hola-discover-link">
                      <span><Icon size={20}/></span><b>{item.label}</b>
                    </button>;
                  })}
                </div>
              </section>
            ))}
          </div>
        </Modal>

        {/* شاشات كاملة */}
        {view === "lesson" && param ? (
          <LessonPlayer
            key={`${param}-${practice}-${exam}`}
            lessonId={param}
            practice={practice}
            exam={exam}
          />
        ) : null}
        {view === "story" && param ? <StoryReader key={param} storyId={param} /> : null}
        {view === "placement" ? <PlacementView /> : null}
        {view === "grammar-topic" && param ? <GrammarView key={param} topicId={param} /> : null}
        {view === "character-chat" && param ? (
          <CharacterChat key={`${param}-${chatScene ?? "free"}`} characterId={param} sceneId={chatScene} />
        ) : null}

        {/* الإشعارات */}
        <div className="no-print pointer-events-none fixed inset-x-0 top-4 z-[70] flex flex-col items-center gap-2 px-3">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={cn(
                "animate-rise pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl border-2 border-b-4 px-4 py-2.5 text-sm font-bold shadow-sm",
                t.tone === "ok"
                  ? "border-mint-dark bg-mint text-white"
                  : t.tone === "err"
                    ? "border-coral-dark bg-coral text-white"
                    : "border-sand bg-surface text-ink",
              )}
            >
              {t.icon ? <span className="text-xl">{t.icon}</span> : null}
              <span>{t.text}</span>
            </div>
          ))}
        </div>
      </div>
    </AppCtx.Provider>
  );
}

export function PageHeader({
  title,
  subtitle,
  icon,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
}) {
  return (
    <header className="hola-page-heading">
      <div className="hola-page-heading-icon">{icon ?? <Sparkles size={25}/>}</div>
      <div className="min-w-0 flex-1">
        <span className="hola-page-eyebrow">HOLA · LEARNING SPACE</span>
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      <span className="hola-heading-sparkle" aria-hidden="true">✳</span>
    </header>
  );
}
