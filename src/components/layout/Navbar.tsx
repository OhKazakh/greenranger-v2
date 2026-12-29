"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Leaf, Menu, X, LogOut, User as UserIcon, LayoutDashboard } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { IconSwap } from "@/components/ui/icon-swap";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { CitySwitcher } from "@/components/layout/CitySwitcher";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useLang } from "@/context/LangContext";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import type { TKey } from "@/context/LangContext";

const NAV_LINKS: { href: string; labelKey: TKey }[] = [
  { href: "/map", labelKey: "nav.map" },
  { href: "/locations", labelKey: "nav.locations" },
  { href: "/submit", labelKey: "nav.submit" },
  { href: "/board", labelKey: "nav.board" },
  { href: "/about", labelKey: "nav.about" },
];

export function Navbar() {
  const { t } = useLang();
  const { user, isAuthenticated, logout } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const NavLink = ({
    href,
    labelKey,
    onClick,
    mobile = false,
  }: {
    href: string;
    labelKey: TKey;
    onClick?: () => void;
    mobile?: boolean;
  }) => {
    const isActive = pathname === href || pathname.startsWith(href + "/");
    return (
      <Link
        href={href}
        onClick={onClick}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          mobile ? "phone-press flex w-full min-h-12 items-center rounded-lg px-3 text-base font-medium transition-colors duration-150" : "text-sm font-medium whitespace-nowrap transition-colors duration-150",
          mobile && isActive && "bg-accent/10",
          isActive
            ? "text-accent"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        {t(labelKey)}
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <Link href="/map" aria-label="GreenRanger" className="phone-press min-h-11 md:min-h-0 flex items-center gap-2 shrink-0">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: "var(--forest)" }}
          >
            <Leaf className="w-4 h-4" style={{ color: "var(--teal)" }} />
          </div>
          <span className="heading text-sm font-bold text-foreground">
            GreenRanger
          </span>
        </Link>

        <nav className="hidden xl:flex items-center gap-6">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.href} href={link.href} labelKey={link.labelKey} />
          ))}
        </nav>

        <div className="hidden xl:flex items-center gap-2 shrink-0 whitespace-nowrap">
          <CitySwitcher />
          <LanguageSwitcher />
          <ThemeToggle />
          <Separator orientation="vertical" className="h-5" />
          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              {user?.role === "admin" && (
                <Link
                  href="/admin"
                  className={cn(
                    "flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg transition-colors",
                    pathname === "/admin"
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  {t("nav.admin")}
                </Link>
              )}
              <Link
                href="/profile"
                className={cn(
                  "text-xs flex items-center gap-1 px-2 py-1 rounded-lg transition-colors",
                  pathname === "/profile"
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                <UserIcon className="w-3.5 h-3.5" />
                {user?.name}
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                className="text-xs h-8"
              >
                <LogOut className="w-3.5 h-3.5 mr-1" />
                {t("nav.logout")}
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-1">
              <ButtonLink href="/login" variant="ghost" size="sm" className="text-xs h-8">{t("nav.login")}</ButtonLink>
              <ButtonLink href="/register" size="sm" className="text-xs h-8">{t("nav.register")}</ButtonLink>
            </div>
          )}
        </div>

        <div className="xl:hidden flex items-center gap-2">
          <ThemeToggle />
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger aria-label={t("nav.menu")} className="phone-press inline-flex items-center justify-center h-11 w-11 rounded-lg hover:bg-muted transition-colors text-foreground">
              <IconSwap on={mobileOpen} onIcon={<X className="h-5 w-5" />} offIcon={<Menu className="h-5 w-5" />} />
            </SheetTrigger>
            <SheetContent side="right" className="w-72 max-w-[82vw] rounded-l-2xl overflow-y-auto overscroll-contain pt-12 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <SheetTitle className="sr-only">{t("nav.menu")}</SheetTitle>
              <div className="flex flex-col gap-6">
                <nav className="phone-stagger flex flex-col gap-1">
                  {NAV_LINKS.map((link, i) => (
                    <div key={link.href} style={{ "--row": i } as CSSProperties}>
                      <NavLink
                        mobile
                        href={link.href}
                        labelKey={link.labelKey}
                        onClick={() => setMobileOpen(false)}
                      />
                    </div>
                  ))}
                </nav>

                <Separator />
                <CitySwitcher />
                <LanguageSwitcher />
                <Separator />

                {isAuthenticated ? (
                  <div className="flex flex-col gap-2">
                    <Link
                      href="/profile"
                      onClick={() => setMobileOpen(false)}
                      aria-current={pathname === "/profile" ? "page" : undefined}
                      className={cn("phone-press min-h-12 w-full rounded-lg px-3 flex items-center gap-2 text-base font-medium text-muted-foreground hover:text-foreground transition-colors", pathname === "/profile" && "bg-accent/10 text-accent")}
                    >
                      <UserIcon className="w-4 h-4" />
                      {t("nav.profile")}
                    </Link>
                    <p className="text-[13px] text-muted-foreground">
                      {user?.name} · {user?.email}
                    </p>
                    {user?.role === "admin" && (
                      <Link
                        href="/admin"
                        onClick={() => setMobileOpen(false)}
                        aria-current={pathname === "/admin" ? "page" : undefined}
                        className={cn("phone-press min-h-12 w-full rounded-lg px-3 flex items-center gap-2 text-base font-medium text-muted-foreground hover:text-foreground transition-colors", pathname === "/admin" && "bg-accent/10 text-accent")}
                      >
                        <LayoutDashboard className="w-4 h-4" />
                        {t("nav.admin")}
                      </Link>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className="phone-press min-h-12 text-base"
                      onClick={() => {
                        logout();
                        setMobileOpen(false);
                      }}
                    >
                      <LogOut className="w-3.5 h-3.5 mr-2" />
                      {t("nav.logout")}
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <ButtonLink href="/login" variant="outline" size="sm" className="phone-press min-h-12 text-base" onClick={() => setMobileOpen(false)}>{t("nav.login")}</ButtonLink>
                    <ButtonLink href="/register" size="sm" className="phone-press min-h-12 text-base" onClick={() => setMobileOpen(false)}>{t("nav.register")}</ButtonLink>
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
