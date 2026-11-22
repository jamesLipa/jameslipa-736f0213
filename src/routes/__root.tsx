import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { CartSheet } from "@/components/app/CartSheet";
import { Footer } from "@/components/app/Footer";
import { FxLayer } from "@/components/app/FxLayer";
import { BottomNav, Header } from "@/components/app/Header";
import { IntroGate } from "@/components/app/IntroGate";
import { WhatsAppButton } from "@/components/app/WhatsAppButton";
import { Toaster } from "@/components/ui/sonner";
import { startAccountSync } from "@/lib/account/sync";
import { hydrateGame } from "@/lib/game/store";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <p className="hud-label text-primary">Zona no explorada</p>
        <h1 className="mt-2 font-display text-7xl font-extrabold text-foreground">404</h1>
        <p className="mt-2 text-sm text-muted-foreground">Esta página no existe o se movió a otro universo.</p>
        <div className="mt-6">
          <Link to="/" className="bg-cta inline-flex rounded-full px-6 py-3 font-mono text-xs font-bold tracking-widest text-primary-foreground">
            VOLVER AL INICIO
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Esta página no cargó</h1>
        <p className="mt-2 text-sm text-muted-foreground">Algo salió mal. Intenta de nuevo o vuelve al inicio.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Intentar de nuevo
          </button>
          <a href="/" className="inline-flex items-center justify-center rounded-full border border-input px-4 py-2 text-sm font-medium text-foreground">
            Inicio
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#0f1714" },
      { title: "James Lipa | Global Community" },
      { name: "description", content: "Sube de nivel con XP, rachas y micro tareas en 26 categorías creativas." },
      { name: "author", content: "James Lipa" },
      { property: "og:title", content: "James Lipa | Global Community" },
      { property: "og:description", content: "Sube de nivel con XP, rachas y micro tareas en 26 categorías creativas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=JetBrains+Mono:wght@500;600;700;800&family=Manrope:wght@400;500;600;700&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="es-MX" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    hydrateGame();
    startAccountSync();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      <BottomNav />
      <WhatsAppButton />
      <CartSheet />
      <FxLayer />
      <IntroGate />
      <Toaster position="top-center" theme="dark" />
    </QueryClientProvider>
  );
}
