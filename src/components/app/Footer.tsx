import { Instagram } from "lucide-react";

import { WhatsAppIcon, whatsappUrl } from "@/components/app/WhatsAppButton";
import { CONTACT } from "@/lib/game/data";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border bg-surface/60 pb-48 pt-8 md:pb-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 text-center md:flex-row md:justify-between md:text-left">
        <div>
          <p className="font-display text-lg font-extrabold tracking-tight">
            James <span className="text-gradient-gold">Lipa</span> <span className="text-muted-foreground">|</span> Global Community
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Todos los Derechos Reservados © 2026</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
          <a href={CONTACT.termsUrl} target="_blank" rel="noreferrer" className="font-semibold text-gold underline-offset-4 hover:underline">
            Términos y condiciones
          </a>
          <a href={whatsappUrl()} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="text-muted-foreground transition-colors hover:text-foreground">
            <WhatsAppIcon className="size-5" />
          </a>
          <a href={`https://instagram.com/${CONTACT.instagram}`} target="_blank" rel="noreferrer" aria-label="Instagram" className="text-muted-foreground transition-colors hover:text-foreground">
            <Instagram className="size-5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
