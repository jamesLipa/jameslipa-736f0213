import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { KeyRound } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { game } from "@/lib/game/store";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nueva contraseña | James Lipa Global Community" },
      { name: "description", content: "Crea una nueva contraseña para tu cuenta de James Lipa Global Community." },
      { property: "og:title", content: "Nueva contraseña | James Lipa Global Community" },
      { property: "og:description", content: "Recupera el acceso a tu cuenta y tu progreso." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setReady(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    void supabase.auth.getSession().then(({ data: d }) => d.session && setReady(true));
    return () => data.subscription.unsubscribe();
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return game.aiError("Tu contraseña debe tener al menos 6 caracteres");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return game.aiError("No pudimos cambiar tu contraseña. Pide un nuevo enlace.");
    toast.success("Contraseña actualizada");
    void navigate({ to: "/progreso", replace: true });
  };

  return (
    <div className="mx-auto max-w-md px-4 pt-8">
      <p className="hud-label text-primary">Recover access</p>
      <h1 className="mt-2 text-5xl font-extrabold">Nueva contraseña.</h1>
      <form onSubmit={submit} className="glass mt-6 flex flex-col gap-3 rounded-[2rem] p-6">
        <span className="bg-gold-gradient grid size-12 place-items-center rounded-2xl text-gold-foreground">
          <KeyRound className="size-5" />
        </span>
        {ready ? (
          <>
            <label className="flex flex-col gap-1.5">
              <span className="hud-label text-muted-foreground">Nueva contraseña</span>
              <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" className="h-12 rounded-2xl border border-input bg-surface-2/60 px-4 text-base outline-none focus:border-primary" />
            </label>
            <button type="submit" disabled={busy} className="bg-cta rounded-full py-4 font-mono text-xs font-extrabold tracking-widest text-primary-foreground disabled:opacity-60">
              {busy ? "GUARDANDO…" : "GUARDAR CONTRASEÑA"}
            </button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Abre esta página desde el enlace que te enviamos por correo.</p>
        )}
      </form>
    </div>
  );
}
