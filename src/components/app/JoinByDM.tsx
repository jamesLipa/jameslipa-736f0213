import { motion } from "motion/react";
import { Instagram, MessageCircle } from "lucide-react";

import { WhatsAppIcon } from "@/components/app/WhatsAppButton";
import { CONTACT } from "@/lib/game/data";
import { game } from "@/lib/game/store";

const msg = encodeURIComponent(CONTACT.joinMessage);

/** "Join by direct message" — opens a DM on Meta apps with a prefilled join message. */
export function JoinByDM() {
  const channels = [
    { label: "Instagram", hint: `@${CONTACT.instagram}`, href: `https://ig.me/m/${CONTACT.instagram}`, icon: <Instagram className="size-6" /> },
    CONTACT.facebook
      ? { label: "Messenger", hint: "Facebook", href: `https://m.me/${CONTACT.facebook}?text=${msg}`, icon: <MessageCircle className="size-6" /> }
      : null,
    { label: "WhatsApp", hint: "Mensaje directo", href: `https://wa.me/${CONTACT.whatsapp}?text=${msg}`, icon: <WhatsAppIcon className="size-6" /> },
  ].filter((c): c is NonNullable<typeof c> => c !== null);

  return (
    <section className="mt-16">
      <p className="hud-label text-gold">Únete hoy</p>
      <h2 className="mt-2 text-4xl font-extrabold sm:text-5xl">Escríbenos y entra.</h2>
      <p className="mt-2 text-muted-foreground">Mándanos un mensaje directo por tu red favorita y te ayudamos a registrarte.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {channels.map((c, i) => (
          <motion.a
            key={c.label}
            href={c.href}
            target="_blank"
            rel="noreferrer"
            onClick={() => game.tap()}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
            whileTap={{ scale: 0.96 }}
            className="glass flex items-center gap-4 rounded-3xl p-5 transition-colors hover:border-primary"
          >
            <span className="grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">{c.icon}</span>
            <span>
              <span className="block font-bold">{c.label}</span>
              <span className="block text-xs text-muted-foreground">{c.hint}</span>
            </span>
          </motion.a>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">En Instagram, escribe “Quiero unirme” al abrir el chat.</p>
    </section>
  );
}
