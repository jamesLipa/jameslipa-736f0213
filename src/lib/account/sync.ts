import type { Session } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";

import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { INITIAL_STATE, hasProgress, mergeProgress, type GameState } from "@/lib/game/engine";
import { game, getGameState, onGameChange, replaceGameState } from "@/lib/game/store";

/** Which account the progress saved on this device belongs to ("" = guest). */
const OWNER_KEY = "jl-global-community-owner";
const SAVE_DELAY_MS = 800;

export type SyncStatus = "off" | "loading" | "saving" | "saved" | "error";
type AccountState = { session: Session | null; ready: boolean; status: SyncStatus };

let account: AccountState = { session: null, ready: false, status: "off" };
const subs = new Set<() => void>();
let started = false;
let loadedFor: string | null = null;
let applyingRemote = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function set(patch: Partial<AccountState>) {
  account = { ...account, ...patch };
  subs.forEach((s) => s());
}

const readOwner = () => {
  try {
    return window.localStorage.getItem(OWNER_KEY) ?? "";
  } catch {
    return "";
  }
};
const writeOwner = (id: string) => {
  try {
    if (id) window.localStorage.setItem(OWNER_KEY, id);
    else window.localStorage.removeItem(OWNER_KEY);
  } catch {
    /* storage blocked */
  }
};

async function save(userId: string, state: GameState) {
  set({ status: "saving" });
  const { error } = await supabase
    .from("player_progress")
    .upsert({ user_id: userId, state: state as unknown as Json }, { onConflict: "user_id" });
  set({ status: error ? "error" : "saved" });
}

async function loadAccount(session: Session) {
  const userId = session.user.id;
  if (loadedFor === userId) return;
  loadedFor = userId;
  set({ status: "loading" });
  const { data, error } = await supabase.from("player_progress").select("state").eq("user_id", userId).maybeSingle();
  if (error) {
    loadedFor = null;
    set({ status: "error" });
    return;
  }
  const remote = data?.state ? ({ ...INITIAL_STATE, ...(data.state as unknown as Partial<GameState>) } as GameState) : null;
  const owner = readOwner();
  const local = getGameState();
  // Progress left by another account on this device is never mixed into this one.
  const device = owner && owner !== userId ? null : local;
  const merged = remote && device ? mergeProgress(device, remote) : remote ? { ...remote, soundOn: local.soundOn } : (device ?? INITIAL_STATE);

  applyingRemote = true;
  replaceGameState(merged);
  applyingRemote = false;
  writeOwner(userId);
  await save(userId, merged);

  if (!owner && device && hasProgress(device)) game.accountLinked(remote ? "Unimos tu avance con tu cuenta" : "Tu progreso quedó guardado en tu cuenta");
}

function scheduleSave(state: GameState) {
  const userId = account.session?.user.id;
  if (!userId || applyingRemote || loadedFor !== userId || account.status === "loading") return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void save(userId, state), SAVE_DELAY_MS);
}

/** Starts listening to sign-in/out and keeps progress saved in the account. Call once after the game hydrates. */
export function startAccountSync() {
  if (started) return;
  started = true;
  onGameChange(scheduleSave);
  supabase.auth.onAuthStateChange((event, session) => {
    set({ session, ready: true, status: session ? account.status : "off" });
    if (session && (event === "INITIAL_SESSION" || event === "SIGNED_IN" || event === "USER_UPDATED")) {
      // Defer so the auth callback never awaits database calls.
      setTimeout(() => void loadAccount(session), 0);
    }
    if (event === "SIGNED_OUT") {
      if (saveTimer) clearTimeout(saveTimer);
      loadedFor = null;
      writeOwner("");
      game.signedOut();
    }
  });
}

/** Saves any pending change right away, then signs out. */
export async function signOut() {
  const userId = account.session?.user.id;
  if (saveTimer && userId) {
    clearTimeout(saveTimer);
    await save(userId, getGameState());
  }
  await supabase.auth.signOut();
}

function subscribe(cb: () => void) {
  subs.add(cb);
  return () => {
    subs.delete(cb);
  };
}

const SERVER: AccountState = { session: null, ready: false, status: "off" };

export function useAccount(): AccountState {
  return useSyncExternalStore(subscribe, () => account, () => SERVER);
}

/** Friendly name for the signed-in person. */
export function accountName(session: Session | null): string {
  const meta = session?.user.user_metadata as { full_name?: string; name?: string } | undefined;
  return meta?.full_name || meta?.name || session?.user.email?.split("@")[0] || session?.user.phone || "Tu cuenta";
}
