"use client";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** True after hydration — use before reading persisted client state (cart, wishlist) to avoid mismatches. */
export function useMounted() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
