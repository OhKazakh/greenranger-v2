"use client";

import { Camera, Code2, Mail, MapPinPlus, Navigation } from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";
import { useLang } from "@/context/LangContext";

// lucide-react dropped brand/logo icons — inline glyph, same 24x24 stroke style.
function InstagramIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

export default function AboutPage() {
  const { t } = useLang();

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">

      <section>
        <h1 className="heading text-4xl sm:text-6xl leading-[0.98] text-balance mb-6">
          {t("about.title")}
        </h1>
        <p className="text-lg leading-relaxed text-muted-foreground max-w-[56ch]">
          {t("about.serviceDesc")}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 mt-8">
          <ButtonLink href="/map" size="lg">{t("about.openMap")}</ButtonLink>
          <ButtonLink href="/submit" size="lg" variant="outline">{t("about.addPoint")}</ButtonLink>
          <ButtonLink href="/seoul-gaps" size="lg" variant="outline">{t("about.gaps")}</ButtonLink>
        </div>
      </section>

      <ul className="divide-y divide-border border-y border-border">
        {([
          [Navigation, "about.nearest"],
          [Camera, "about.photo"],
          [MapPinPlus, "about.add"],
        ] as const).map(([Icon, key]) => (
          <li key={key} className="flex items-start gap-4 py-5 text-base leading-relaxed">
            <Icon className="w-5 h-5 mt-1 shrink-0 text-accent" aria-hidden="true" />
            {t(key)}
          </li>
        ))}
      </ul>

      <section className="rounded-2xl p-6 sm:p-8 text-white" style={{ background: "var(--forest)" }}>
        <h2 className="heading text-4xl sm:text-5xl leading-none">{t("about.awardTitle")}</h2>
        <p className="mt-3 text-base text-white/85">{t("about.awardDesc")}</p>
      </section>

      <section>
        <h2 className="heading text-2xl mb-6">{t("about.contactLabel")}</h2>

        <div className="flex flex-col gap-1 mb-6">
          <p className="text-lg font-semibold text-foreground">Danial Baluanov</p>
          <p className="text-sm text-muted-foreground">{t("about.role")}</p>
        </div>

        <div className="space-y-3">
          <a href="mailto:danbaluanov@gmail.com" className="flex items-center gap-3 group w-fit">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: "var(--teal-soft)" }}
            >
              <Mail className="w-4 h-4" style={{ color: "var(--teal)" }} />
            </div>
            <span className="text-[15px] text-foreground group-hover:text-accent transition-colors">
              danbaluanov@gmail.com
            </span>
          </a>

          <a
            href="https://github.com/OhKazakh"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 group w-fit"
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: "var(--teal-soft)" }}
            >
              <Code2 className="w-4 h-4" style={{ color: "var(--teal)" }} />
            </div>
            <span className="text-[15px] text-foreground group-hover:text-accent transition-colors">
              github.com/OhKazakh
            </span>
          </a>

          <a
            href="https://instagram.com/ohkazakh"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 group w-fit"
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: "var(--teal-soft)" }}
            >
              <InstagramIcon className="w-4 h-4" style={{ color: "var(--teal)" }} />
            </div>
            <span className="text-[15px] text-foreground group-hover:text-accent transition-colors">
              @ohkazakh
            </span>
          </a>
        </div>
      </section>

      <p className="text-[12px] text-muted-foreground">
        © {new Date().getFullYear()} Danial Baluanov · GreenRanger
      </p>

    </div>
  );
}
