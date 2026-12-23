"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useLang } from "@/context/LangContext";
import { deleteAccount } from "@/lib/api";

export function DeleteAccount() {
  const { t } = useLang();
  const { setUser } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<"wrong" | "failed" | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(password);
      setUser(null);
      toast.success(t("profile.deleted"));
      router.push("/map");
    } catch (err) {
      setError((err as { status?: number }).status === 401 ? "wrong" : "failed");
      setBusy(false);
    }
  }

  return (
    <section className="mt-12 pt-6 border-t border-border">
      <h2 className="heading text-sm font-semibold mb-1">{t("profile.deleteTitle")}</h2>
      <p className="text-xs text-muted-foreground mb-3 max-w-[60ch]">{t("profile.deleteHint")}</p>

      {!open ? (
        <Button variant="destructive" onClick={() => setOpen(true)}>
          {t("profile.deleteButton")}
        </Button>
      ) : (
        <form onSubmit={confirm} className="space-y-3 max-w-sm">
          <Input
            type="password"
            autoComplete="current-password"
            maxLength={72}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("profile.deletePassword")}
            aria-label={t("profile.deletePassword")}
          />
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {t(error === "wrong" ? "profile.deleteWrongPassword" : "profile.deleteFailed")}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" variant="destructive" disabled={busy || !password}>
              {t("profile.deleteConfirm")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setOpen(false);
                setPassword("");
                setError(null);
              }}
            >
              {t("profile.deleteCancel")}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
