import { motion } from "motion/react";

import { CONTACT } from "@/lib/game/data";
import { game } from "@/lib/game/store";

export const whatsappUrl = (text: string = CONTACT.whatsappGreeting) => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`;

export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className} fill="currentColor">
      <path d="M16.02 3C8.84 3 3 8.83 3 16c0 2.29.6 4.53 1.75 6.5L3 29l6.68-1.74A13 13 0 0 0 16.02 29C23.2 29 29 23.17 29 16S23.2 3 16.02 3Zm0 23.8c-2 0-3.94-.53-5.64-1.54l-.4-.24-3.96 1.03 1.06-3.86-.26-.4A10.77 10.77 0 0 1 5.2 16c0-5.96 4.85-10.8 10.82-10.8 5.96 0 10.8 4.84 10.8 10.8 0 5.96-4.84 10.8-10.8 10.8Zm5.93-8.09c-.33-.16-1.93-.95-2.23-1.06-.3-.11-.52-.16-.73.16-.22.33-.84 1.06-1.03 1.28-.19.22-.38.24-.7.08-.33-.16-1.38-.5-2.62-1.6-.97-.86-1.62-1.93-1.81-2.25-.19-.33-.02-.5.14-.67.15-.14.33-.38.49-.57.16-.19.22-.33.33-.54.11-.22.05-.41-.03-.57-.08-.16-.73-1.76-1-2.41-.27-.63-.53-.55-.73-.56h-.62c-.22 0-.57.08-.87.41-.3.33-1.14 1.11-1.14 2.71s1.17 3.15 1.33 3.36c.16.22 2.3 3.5 5.57 4.91.78.34 1.39.54 1.86.69.78.25 1.5.21 2.06.13.63-.09 1.93-.79 2.2-1.55.27-.76.27-1.41.19-1.55-.08-.13-.3-.21-.62-.37Z" />
    </svg>
  );
}

/** Floating WhatsApp shortcut, sits above the mobile bottom menu. */
export function WhatsAppButton() {
  return (
    <motion.a
      href={whatsappUrl()}
      target="_blank"
      rel="noreferrer"
      aria-label="Escríbenos por WhatsApp"
      onClick={() => game.tap()}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 1.2, type: "spring", stiffness: 260, damping: 16 }}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.9 }}
      className="group fixed bottom-[calc(6.25rem+env(safe-area-inset-bottom))] right-4 z-40 flex items-center gap-2 md:bottom-6 md:right-6"
    >
      <span className="glass hidden rounded-full px-3 py-1.5 text-xs font-semibold text-foreground opacity-0 transition-opacity group-hover:opacity-100 md:block">
        ¿Dudas? Escríbenos
      </span>
      <span className="relative grid size-14 place-items-center rounded-full bg-whatsapp text-whatsapp-foreground shadow-card">
        <span className="absolute inset-0 animate-ping rounded-full bg-whatsapp/40 [animation-duration:2.4s]" />
        <WhatsAppIcon className="relative size-7" />
      </span>
    </motion.a>
  );
}
