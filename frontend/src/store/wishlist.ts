"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Saved product ids. Signed-in shoppers' lists are also kept on the server (see WishlistSync). */
type WishlistState = {
  ids: string[];
  signedIn: boolean;
  toggle: (id: string) => boolean; // returns true when now saved
  remove: (id: string) => void;
  setAll: (ids: string[]) => void;
  setSignedIn: (v: boolean) => void;
};

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      signedIn: false,
      toggle: (id) => {
        const saved = !get().ids.includes(id);
        set((s) => ({ ids: saved ? [id, ...s.ids] : s.ids.filter((i) => i !== id) }));
        return saved;
      },
      remove: (id) => set((s) => ({ ids: s.ids.filter((i) => i !== id) })),
      setAll: (ids) => set({ ids }),
      setSignedIn: (signedIn) => set({ signedIn }),
    }),
    { name: "sn-wishlist", partialize: (s) => ({ ids: s.ids }) },
  ),
);
