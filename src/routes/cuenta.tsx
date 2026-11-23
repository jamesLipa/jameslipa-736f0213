import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { Cloud, CloudOff, LogOut, Mail, RefreshCw } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AccountAvatar } from "@/components/app/AccountAvatar";
import { ProfileEditor } from "@/components/app/ProfileEditor";
import { ProviderButtons } from "@/components/app/ProviderButtons";
import { supabase } from "@/integrations/supabase/client";
import { accountName, signOut, useAccount, type SyncStatus } from "@/lib/account/sync";
import { getLevelInfo, hasProgress } from "@/lib/game/engine";
import { game, useGame, useGameHydrated } from "@/lib/game/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/cuenta")({
  head: () => ({
    meta: [
      { title: "Tu cuenta: guarda tu XP y misiones | James Lipa Global Community" },
      {
        name: "description",
        content:
          "Crea tu cuenta con correo, Google o Apple, arma tu perfil y lleva tu nivel, XP, rachas y misiones a cualquier equipo.",
      },
      { property: "og:title", content: "Tu cuenta | James Lipa Global Community" },
      {
        property: "og:description",
        content: "Tu progreso, niveles y misiones guardados en tu cuenta.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccountPage,
});

const STATUS: Record<SyncStatus, { label: string; tone: string }> = {
  off: { label: "Sin sincronizar", tone: "text-muted-foreground" },
  loading: { label: "Cargando tu progreso…", tone: "text-muted-foreground" },
  saving: { label: "Guardando…", tone: "text-gold" },
  saved: { label: "Progreso guardado en tu cuenta", tone: "text-primary" },
  error: {
    label: "No se pudo guardar. Reintentaremos con tu siguiente avance.",
    tone: "text-destructive",
  },
};

function AccountPage() {
  const { session, ready } = useAccount();
  return (
    <div className="mx-auto max-w-md px-4 pt-8">
      <p className="hud-label text-primary">Your account</p>
      <h1 className="mt-2 text-5xl font-extrabold">Tu cuenta.</h1>
      {!ready ? (
        <div className="glass mt-6 h-64 animate-pulse rounded-[2rem]" />
      ) : session ? (
        <SignedIn />
      ) : (
        <SignInPanel />
      )}
    </div>
  );
}

function SignedIn() {
  const { session, status, profile } = useAccount();
  const s = useGame();
  const navigate = useNavigate();
  const info = getLevelInfo(s.xp);
  const name = accountName(session, profile);
  const st = STATUS[status];

  return (
    <>
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass relative mt-6 overflow-hidden rounded-[2rem] p-6"
      >
        <div className="grid-bg absolute inset-0 opacity-30" />
        <div className="relative">
          <div className="flex items-center gap-4">
            <AccountAvatar className="size-14 rounded-2xl text-2xl" />
            <div className="min-w-0">
              <p className="truncate font-display text-xl font-bold">{name}</p>
              <p className="truncate text-sm text-muted-foreground">
                {profile?.instagram ? `@${profile.instagram} · ` : ""}
                {session?.user.email}
              </p>
            </div>
          </div>
          <p className={cn("mt-4 flex items-center gap-2 text-sm font-semibold", st.tone)}>
            {status === "error" ? (
              <CloudOff className="size-4" />
            ) : status === "saving" || status === "loading" ? (
              <RefreshCw className="size-4 animate-spin" />
            ) : (
              <Cloud className="size-4" />
            )}
            {st.label}
          </p>
          <div className="mt-5 grid grid-cols-3 gap-2 text-center">
            {[
              ["Nivel", info.current.name],
              ["XP", String(s.xp)],
              ["Misiones", String(s.aiTasks.filter((t) => s.completed[t.id]).length)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-surface-2/70 p-3">
                <p className="hud-label text-muted-foreground">{label}</p>
                <p className="mt-1 truncate font-display text-sm font-bold sm:text-lg">{value}</p>
              </div>
            ))}
          </div>
          <Link
            to="/progreso"
            onClick={() => game.tap()}
            className="bg-cta mt-6 flex w-full justify-center rounded-full py-4 font-mono text-xs font-extrabold tracking-widest text-primary-foreground shadow-glow"
          >
            VER MI PROGRESO →
          </Link>
          <button
            onClick={async () => {
              await signOut();
              toast("Cerraste sesión", { description: "Tu progreso sigue guardado en tu cuenta." });
              void navigate({ to: "/cuenta", replace: true });
            }}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-border py-3 text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            <LogOut className="size-4" /> Cerrar sesión
          </button>
        </div>
      </motion.section>
      <ProfileEditor />
    </>
  );
}

type Mode = "entrar" | "crear" | "recuperar";

function SignInPanel() {
  const navigate = useNavigate();
  const s = useGame();
  const hydrated = useGameHydrated();
  const [mode, setMode] = useState<Mode>("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const done = () => void navigate({ to: "/progreso" });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const mail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return game.aiError("Escribe un correo válido");
    if (mode !== "recuperar" && password.length < 6)
      return game.aiError("Tu contraseña debe tener al menos 6 caracteres");
    game.tap();
    setBusy(true);
    try {
      if (mode === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email: mail, password });
        if (error)
          return game.aiError(
            error.message.includes("confirm")
              ? "Confirma tu correo desde el enlace que te enviamos"
              : "Correo o contraseña incorrectos",
          );
        toast.success("¡Bienvenid@ de vuelta!");
        done();
      } else if (mode === "crear") {
        const { data, error } = await supabase.auth.signUp({
          email: mail,
          password,
          options: { emailRedirectTo: `${window.location.origin}/cuenta` },
        });
        if (error)
          return game.aiError(
            error.message.includes("registered")
              ? "Ese correo ya tiene cuenta. Entra con él."
              : "No pudimos crear tu cuenta. Intenta de nuevo.",
          );
        if (data.session) {
          toast.success("¡Tu cuenta está lista!");
          done();
        } else setSentTo(mail);
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(mail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) return game.aiError("No pudimos enviar el correo. Intenta de nuevo.");
        setSentTo(mail);
      }
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <motion.section
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass mt-6 rounded-[2rem] p-6 text-center"
      >
        <span className="bg-gold-gradient mx-auto grid size-14 place-items-center rounded-2xl text-gold-foreground">
          <Mail className="size-6" />
        </span>
        <p className="mt-4 font-display text-2xl font-bold">Revisa tu correo</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Te enviamos un enlace a <span className="font-semibold text-foreground">{sentTo}</span>
          {mode === "recuperar"
            ? " para crear una nueva contraseña."
            : " para confirmar tu cuenta. Al abrirlo, tu progreso se guardará automáticamente."}
        </p>
        <button
          onClick={() => {
            setSentTo(null);
            setMode("entrar");
          }}
          className="mt-5 text-sm font-semibold text-primary"
        >
          Volver
        </button>
      </motion.section>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass mt-6 rounded-[2rem] p-6"
    >
      <p className="text-sm text-muted-foreground">
        Guarda tu XP, niveles, rachas, registros y misiones para seguir desde cualquier celular o
        computadora.
      </p>
      {hydrated && hasProgress(s) && (
        <p className="mt-3 rounded-2xl bg-primary/10 px-3 py-2 text-sm font-semibold text-primary">
          Tu avance actual ({s.xp} XP) se guardará en tu cuenta al entrar.
        </p>
      )}

      <div className="mt-5">
        <ProviderButtons onSignedIn={done} />
      </div>

      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> o con tu correo{" "}
        <span className="h-px flex-1 bg-border" />
      </div>

      <>
        {mode !== "recuperar" && (
          <div className="mb-4 grid grid-cols-2 gap-1 rounded-full bg-surface-2 p-1">
            {(["entrar", "crear"] as const).map((m) => (
              <button
                key={m}
                onClick={() => {
                  game.tap();
                  setMode(m);
                }}
                className={cn(
                  "rounded-full py-2 text-sm font-semibold transition-colors",
                  mode === m ? "bg-secondary text-foreground" : "text-muted-foreground",
                )}
              >
                {m === "entrar" ? "Entrar" : "Crear cuenta"}
              </button>
            ))}
          </div>
        )}
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="hud-label text-muted-foreground">Correo</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              className="h-12 rounded-2xl border border-input bg-surface-2/60 px-4 text-base outline-none focus:border-primary"
            />
          </label>
          <AnimatePresence initial={false}>
            {mode !== "recuperar" && (
              <motion.label
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex flex-col gap-1.5 overflow-hidden"
              >
                <span className="hud-label text-muted-foreground">Contraseña</span>
                <input
                  type="password"
                  autoComplete={mode === "crear" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="h-12 rounded-2xl border border-input bg-surface-2/60 px-4 text-base outline-none focus:border-primary"
                />
              </motion.label>
            )}
          </AnimatePresence>
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="submit"
            disabled={busy}
            className="bg-cta mt-1 rounded-full py-4 font-mono text-xs font-extrabold tracking-widest text-primary-foreground shadow-glow disabled:opacity-60"
          >
            {busy
              ? "UN MOMENTO…"
              : mode === "entrar"
                ? "ENTRAR"
                : mode === "crear"
                  ? "CREAR MI CUENTA"
                  : "ENVIAR ENLACE"}
          </motion.button>
        </form>
        <button
          onClick={() => setMode(mode === "recuperar" ? "entrar" : "recuperar")}
          className="mt-4 w-full text-center text-sm text-muted-foreground hover:text-foreground"
        >
          {mode === "recuperar" ? "Volver a entrar" : "¿Olvidaste tu contraseña?"}
        </button>
      </>
    </motion.section>
  );
}
