"use client";

import { useState } from "react";
import { toast } from "sonner";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useLang } from "@/context/LangContext";
import { confirmPoint, reportPoint, type ReportKind } from "@/lib/api";

const KINDS: ReportKind[] = ["CLOSED", "WRONG_HOURS", "WRONG_ADDRESS", "NOT_ACCEPTED", "OTHER"];
const LOCALES = { ru: "ru-RU", kk: "kk-KZ", ko: "ko-KR", en: "en-US" } as const;

// When someone last vouched for the point, a button to vouch again, and a way to report
// what is wrong. Only for points in the database; the Seoul list is read-only.
export function PointTrust({ slug, lastConfirmedAt }: { slug: string; lastConfirmedAt: string | null }) {
  const { isAuthenticated } = useAuth();
  const { t, lang } = useLang();
  const [confirmedAt, setConfirmedAt] = useState(lastConfirmedAt);
  const [reporting, setReporting] = useState(false);
  const [kind, setKind] = useState<ReportKind>("CLOSED");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>, ok: string) {
    setBusy(true);
    try {
      await action();
      toast.success(ok);
    } catch (err) {
      const status = (err as { status?: number }).status;
      toast.error(status === 409 ? t("trust.already") : t("trust.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-lg border border-border p-4 text-sm">
      <p className="text-muted-foreground">
        {confirmedAt
          ? t("trust.confirmedOn").replace("{date}", new Date(confirmedAt).toLocaleDateString(LOCALES[lang]))
          : t("trust.unconfirmed")}
      </p>
      {!isAuthenticated ? (
        <p className="mt-2">
          <Link href="/login" className="underline">{t("trust.login")}</Link>
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            className="rounded-md border border-border px-3 py-1.5 font-medium hover:bg-muted disabled:opacity-60"
            onClick={() =>
              run(async () => setConfirmedAt((await confirmPoint(slug)).lastConfirmedAt), t("trust.confirmed"))
            }
          >
            {t("trust.confirmBtn")}
          </button>
          <button
            type="button"
            className="rounded-md px-3 py-1.5 text-muted-foreground underline"
            onClick={() => setReporting((r) => !r)}
            aria-expanded={reporting}
          >
            {t("trust.reportBtn")}
          </button>
        </div>
      )}
      {reporting && isAuthenticated && (
        <form
          className="mt-3 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              await reportPoint(slug, kind, note.trim());
              setReporting(false);
              setNote("");
            }, t("trust.sent"));
          }}
        >
          <label className="block font-medium" htmlFor="report-kind">{t("trust.reportTitle")}</label>
          <select
            id="report-kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as ReportKind)}
            className="w-full rounded-md border border-border bg-background px-2 py-1.5"
          >
            {KINDS.map((k) => (
              <option key={k} value={k}>{t(`trust.kinds.${k}`)}</option>
            ))}
          </select>
          <textarea
            value={note}
            maxLength={1000}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("trust.notePlaceholder")}
            className="w-full rounded-md border border-border bg-background px-2 py-1.5"
            rows={2}
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-foreground px-3 py-1.5 font-medium text-background disabled:opacity-60"
          >
            {t("trust.send")}
          </button>
        </form>
      )}
    </div>
  );
}
