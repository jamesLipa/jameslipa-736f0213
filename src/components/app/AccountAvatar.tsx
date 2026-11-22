import { accountName, useAccount } from "@/lib/account/sync";
import { cn } from "@/lib/utils";

/** Profile photo of the signed-in person, or their initial on gold. */
export function AccountAvatar({ className }: { className?: string }) {
  const { session, profile, avatarSrc } = useAccount();
  const name = accountName(session, profile);
  return avatarSrc ? (
    <img src={avatarSrc} alt={name} referrerPolicy="no-referrer" className={cn("shrink-0 object-cover", className)} />
  ) : (
    <span className={cn("bg-gold-gradient grid shrink-0 place-items-center font-display font-extrabold text-gold-foreground", className)}>{name.slice(0, 1).toUpperCase()}</span>
  );
}
