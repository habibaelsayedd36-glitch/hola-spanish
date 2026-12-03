export type Theme = "light" | "dark";

const KEY = "hola_theme";
const listeners = new Set<() => void>();
let theme: Theme = "light";
let initialized = false;

/** يقرأ السمة المطبّقة فعلياً على الصفحة (بعد سكربت التهيئة في layout) */
export function getTheme(): Theme {
  if (typeof document !== "undefined" && !initialized) {
    initialized = true;
    theme = document.documentElement.classList.contains("dark") ? "dark" : "light";
  }
  return theme;
}

export function getServerTheme(): Theme {
  return "light";
}

export function subscribeTheme(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function setTheme(next: Theme): void {
  initialized = true;
  theme = next;
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      // ignore
    }
  }
  listeners.forEach((l) => l());
}

export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem('${KEY}');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}`;
