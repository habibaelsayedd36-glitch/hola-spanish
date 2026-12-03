import AppShell from "@/components/AppShell";
import { currentProfile, finalize } from "@/lib/server/profile";
import { dayStr } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function Page() {
  let initialState = null;
  try {
    const profile = await currentProfile();
    if (profile) initialState = (await finalize(profile, dayStr())).state;
  } catch (e) {
    console.error(e);
  }
  return <AppShell initialState={initialState} />;
}
