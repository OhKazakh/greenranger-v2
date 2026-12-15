"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/context/LangContext";

export function Footer() {
  const { t } = useLang();
  // The map fills the screen below the navbar; a footer would make the page scroll.
  if (usePathname() === "/map") return null;
  return (
    <footer className="border-t border-border py-4 text-center text-xs text-muted-foreground">
      <Link href="/privacy" className="hover:underline">
        {t("footer.privacy")}
      </Link>
    </footer>
  );
}
