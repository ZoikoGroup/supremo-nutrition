"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

/**
 * Runs an admin server action with a busy flag, toasts and a router refresh.
 * `busy` holds the key of the running action, so tables can show a spinner on a single row.
 */
export function useMutation() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  const run = useCallback(
    async <T>(
      key: string,
      fn: () => Promise<Result<T>>,
      opts: { success?: string; refresh?: boolean; onSuccess?: (data: T) => void } = {},
    ): Promise<T | undefined> => {
      setBusy(key);
      try {
        const res = await fn();
        if (!res.ok) {
          toast.error(res.error);
          return undefined;
        }
        if (opts.success) toast.success(opts.success);
        opts.onSuccess?.(res.data);
        if (opts.refresh !== false) router.refresh();
        return res.data;
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Something went wrong");
        return undefined;
      } finally {
        setBusy(null);
      }
    },
    [router],
  );

  return { busy, run };
}
