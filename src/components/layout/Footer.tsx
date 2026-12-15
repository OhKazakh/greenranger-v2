"use client";

import Link from "next/link";
import { useLang } from "@/context/LangContext";

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="border-t border-border py-4 text-center text-xs text-muted-foreground">
      <Link href="/privacy" className="hover:underline">
        {t("footer.privacy")}
      </Link>
    </footer>
  );
}
