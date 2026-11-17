import { useSyncExternalStore } from "react";

let cartOpen = false;
const subs = new Set<() => void>();

export function setCartOpen(v: boolean) {
  cartOpen = v;
  subs.forEach((s) => s());
}

export function useCartOpen() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => cartOpen,
    () => false,
  );
}
