const KEY = "hola_onboard_done";
const listeners = new Set<() => void>();
let dismissed = false;
let initialized = false;

/** هل أغلق المستخدم نافذة الترحيب (أو أكملها) من قبل؟ */
export function getOnboardDismissed(): boolean {
  if (typeof window !== "undefined" && !initialized) {
    initialized = true;
    try {
      dismissed = window.localStorage.getItem(KEY) === "1";
    } catch {
      // ignore
    }
  }
  return dismissed;
}

export function getServerOnboardDismissed(): boolean {
  return false;
}

export function subscribeOnboard(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function dismissOnboard(): void {
  initialized = true;
  dismissed = true;
  try {
    window.localStorage.setItem(KEY, "1");
  } catch {
    // ignore
  }
  listeners.forEach((l) => l());
}
