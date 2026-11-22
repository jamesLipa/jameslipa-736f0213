import { motion } from "motion/react";
import { Camera, Instagram, Save } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { AccountAvatar } from "@/components/app/AccountAvatar";
import { saveProfile, uploadAvatar, useAccount } from "@/lib/account/sync";
import { game } from "@/lib/game/store";

const field = "h-12 w-full rounded-2xl border border-input bg-surface-2/60 px-4 text-base outline-none focus:border-primary";

export function ProfileEditor() {
  const { profile } = useAccount();
  const [name, setName] = useState("");
  const [artist, setArtist] = useState("");
  const [instagram, setInstagram] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!profile) return;
    setName(profile.display_name ?? "");
    setArtist(profile.artist_name ?? "");
    setInstagram(profile.instagram ?? "");
  }, [profile]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const ig = instagram.trim().replace(/^@+/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/.*$/, "");
    if (ig && !/^[A-Za-z0-9._]{1,30}$/.test(ig)) return game.aiError("Escribe tu usuario de Instagram, por ejemplo @jamesxlipa");
    setBusy(true);
    const ok = await saveProfile({ display_name: name.trim().slice(0, 60) || null, artist_name: artist.trim().slice(0, 60) || null, instagram: ig || null });
    setBusy(false);
    if (ok) game.accountLinked("Perfil guardado");
    else game.aiError("No pudimos guardar tu perfil. Intenta de nuevo.");
  };

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    const error = await uploadAvatar(file);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
    if (error) game.aiError(error);
    else game.accountLinked("Foto actualizada");
  };

  return (
    <motion.form onSubmit={submit} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass mt-4 flex flex-col gap-3 rounded-[2rem] p-6">
      <p className="hud-label text-gold">Mi perfil</p>
      <div className="flex items-center gap-4">
        <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="relative" aria-label="Cambiar foto de perfil">
          <AccountAvatar className="size-20 rounded-3xl text-3xl" />
          <span className="bg-cta absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full text-primary-foreground shadow-glow">
            <Camera className={uploading ? "size-4 animate-pulse" : "size-4"} />
          </span>
        </button>
        <p className="text-sm text-muted-foreground">{uploading ? "Subiendo tu foto…" : "Toca la foto para cambiarla. JPG, PNG o WEBP de hasta 2 MB."}</p>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => void pick(e.target.files?.[0])} />
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="hud-label text-muted-foreground">Nombre</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" placeholder="Tu nombre" className={field} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="hud-label text-muted-foreground">Nombre artístico</span>
        <input value={artist} onChange={(e) => setArtist(e.target.value)} maxLength={60} placeholder="Como te conoce tu público" className={field} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="hud-label text-muted-foreground">Instagram</span>
        <span className="relative">
          <Instagram className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={instagram} onChange={(e) => setInstagram(e.target.value)} maxLength={60} placeholder="@tuusuario" className={`${field} pl-10`} />
        </span>
      </label>
      <motion.button whileTap={{ scale: 0.96 }} type="submit" disabled={busy || !profile} className="bg-gold-gradient mt-1 flex items-center justify-center gap-2 rounded-full py-4 font-mono text-xs font-extrabold tracking-widest text-gold-foreground shadow-gold disabled:opacity-60">
        <Save className="size-4" /> {busy ? "GUARDANDO…" : "GUARDAR PERFIL"}
      </motion.button>
    </motion.form>
  );
}
