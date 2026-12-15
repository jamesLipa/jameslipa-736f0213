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
export type Profile = { display_name: string | null; artist_name: string | null; instagram: string | null; avatar_url: string | null };
type AccountState = { session: Session | null; ready: boolean; status: SyncStatus; profile: Profile | null; avatarSrc: string | null };

let account: AccountState = { session: null, ready: false, status: "off", profile: null, avatarSrc: null };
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
    .upsert({ user_id: userId, state: state as unknown as NonNullable<Json> }, { onConflict: "user_id" });
  set({ status: error ? "error" : "saved" });
}

/** Photo URL to show: external photos (Google/Apple) as-is, uploaded photos through a temporary private link. */
async function avatarSrcFor(path: string | null): Promise<string | null> {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  const { data } = await supabase.storage.from("avatars").createSignedUrl(path, 60 * 60 * 6);
  return data?.signedUrl ?? null;
}

async function loadProfile(session: Session) {
  const meta = session.user.user_metadata as { full_name?: string; name?: string; avatar_url?: string; picture?: string };
  let { data } = await supabase.from("profiles").select("display_name, artist_name, instagram, avatar_url").eq("id", session.user.id).maybeSingle();
  if (!data) {
    const fresh = { id: session.user.id, display_name: meta.full_name ?? meta.name ?? null, avatar_url: meta.avatar_url ?? meta.picture ?? null };
    const res = await supabase.from("profiles").upsert(fresh).select("display_name, artist_name, instagram, avatar_url").maybeSingle();
    data = res.data;
  }
  const profile = data ?? { display_name: null, artist_name: null, instagram: null, avatar_url: null };
  set({ profile, avatarSrc: await avatarSrcFor(profile.avatar_url) });
}

/** Saves name, artist name and Instagram. */
export async function saveProfile(patch: Pick<Profile, "display_name" | "artist_name" | "instagram">): Promise<boolean> {
  const userId = account.session?.user.id;
  if (!userId) return false;
  const { data, error } = await supabase.from("profiles").update(patch).eq("id", userId).select("display_name, artist_name, instagram, avatar_url").maybeSingle();
  if (error || !data) return false;
  set({ profile: data });
  return true;
}

/** Uploads a new profile photo to the person's private folder and replaces the old one. */
export async function uploadAvatar(file: File): Promise<string | null> {
  const userId = account.session?.user.id;
  if (!userId) return "Entra a tu cuenta primero";
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return "Usa una foto JPG, PNG o WEBP";
  if (file.size > 2 * 1024 * 1024) return "La foto debe pesar menos de 2 MB";
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/avatar-${Date.now()}.${ext}`;
  const up = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type, upsert: true });
  if (up.error) return "No pudimos subir tu foto. Intenta de nuevo.";
  const old = account.profile?.avatar_url;
  const { data, error } = await supabase.from("profiles").update({ avatar_url: path }).eq("id", userId).select("display_name, artist_name, instagram, avatar_url").maybeSingle();
  if (error || !data) return "No pudimos guardar tu foto. Intenta de nuevo.";
  if (old && !/^https?:\/\//.test(old)) void supabase.storage.from("avatars").remove([old]);
  set({ profile: data, avatarSrc: await avatarSrcFor(path) });
  return null;
}

async function loadAccount(session: Session) {
  const userId = session.user.id;
  if (loadedFor === userId) return;
  loadedFor = userId;
  void loadProfile(session);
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
      set({ profile: null, avatarSrc: null });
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

const SERVER: AccountState = { session: null, ready: false, status: "off", profile: null, avatarSrc: null };

export function useAccount(): AccountState {
  return useSyncExternalStore(subscribe, () => account, () => SERVER);
}

/** Friendly name for the signed-in person: artist name, then name, then email. */
export function accountName(session: Session | null, profile?: Profile | null): string {
  const meta = session?.user.user_metadata as { full_name?: string; name?: string } | undefined;
  return profile?.artist_name || profile?.display_name || meta?.full_name || meta?.name || session?.user.email?.split("@")[0] || "Tu cuenta";
}
