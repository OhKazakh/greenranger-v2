"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail, ArrowLeft, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/context/LangContext";

export default function ForgotPasswordPage() {
  const { t, lang } = useLang();
  const [sent, setSent] = useState(false);

  const schema = z.object({
    email: z.string().email(t("auth.errors.invalidEmail")),
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async ({ email }: { email: string }) => {
    try {
      await apiFetch("/auth/forgot-password", {
        method: "POST",
        // The backend writes this email in ru, en or kk only.
        body: JSON.stringify({ email, lang: lang === "ko" ? "en" : lang }),
      });
      setSent(true);
    } catch {
      toast.error(t("auth.forgotError"));
    }
  };

  if (sent) {
    return (
      <div className="text-center">
        <div className="w-14 h-14 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-7 h-7 text-accent" />
        </div>
        <h2 className="heading text-xl font-bold mb-2">{t("auth.forgotSentTitle")}</h2>
        <p className="text-sm text-muted-foreground mb-6">{t("auth.forgotSentMessage")}</p>
        <Link href="/login" className="text-sm text-accent hover:underline">
          {t("auth.loginLink")}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        {t("auth.forgotBack")}
      </Link>

      <div className="flex items-center gap-3 mb-6">
        <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center">
          <Mail className="w-4.5 h-4.5 text-accent" />
        </div>
        <div>
          <h1 className="heading text-xl font-bold">{t("auth.forgotTitle")}</h1>
          <p className="text-xs text-muted-foreground">{t("auth.forgotSubtitle")}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">{t("auth.forgotEmailLabel")}</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            {...register("email")}
            aria-invalid={!!errors.email} className={errors.email ? "border-destructive" : ""}
          />
          {errors.email && (
            <p role="alert" className="text-xs text-destructive">{errors.email.message as string}</p>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? t("auth.forgotSubmitting") : t("auth.forgotSubmit")}
        </Button>
      </form>
    </div>
  );
}
