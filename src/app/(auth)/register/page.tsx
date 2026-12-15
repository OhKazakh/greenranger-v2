"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLang, type TKey } from "@/context/LangContext";
import { useAuth } from "@/context/AuthContext";
import { register as apiRegister } from "@/lib/api";
import { passwordRule } from "@/lib/password";
import { PasswordChecklist } from "@/components/shared/PasswordChecklist";

const registerSchema = z.object({
  name: z.string().min(2, "auth.errors.nameRequired"),
  email: z.string().email("auth.errors.invalidEmail"),
  password: passwordRule("auth.passwordMin"),
});

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const { t } = useLang();
  const { setUser } = useAuth();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });
  const password = useWatch({ control, name: "password" });

  const onSubmit = async (values: RegisterValues) => {
    try {
      const user = await apiRegister(values);
      setUser(user);
      toast.success(t("auth.welcome").replace("{{name}}", user.name));
      router.push("/map");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("auth.errors.invalidCredentials"));
    }
  };

  return (
    <>
      <h1 className="heading text-xl font-bold text-foreground mb-6 text-center">
        {t("auth.registerTitle")}
      </h1>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {/* Name */}
        <div className="space-y-1.5">
          <Label htmlFor="name">{t("auth.nameLabel")}</Label>
          <Input
            id="name"
            type="text"
            autoComplete="name"
            placeholder={t("auth.namePlaceholder")}
            {...register("name")}
            aria-invalid={!!errors.name} className={errors.name ? "border-destructive" : ""}
          />
          {errors.name && (
            <p role="alert" className="text-xs text-destructive">{t(errors.name.message as TKey)}</p>
          )}
        </div>

        {/* Email */}
        <div className="space-y-1.5">
          <Label htmlFor="email">{t("auth.emailLabel")}</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder={t("auth.emailPlaceholder")}
            {...register("email")}
            aria-invalid={!!errors.email} className={errors.email ? "border-destructive" : ""}
          />
          {errors.email && (
            <p role="alert" className="text-xs text-destructive">{t(errors.email.message as TKey)}</p>
          )}
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <Label htmlFor="password">{t("auth.passwordLabel")}</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            maxLength={72}
            placeholder={t("auth.passwordPlaceholder")}
            {...register("password")}
            aria-invalid={!!errors.password} className={errors.password ? "border-destructive" : ""}
          />
          {errors.password && (
            <p role="alert" className="text-xs text-destructive">{t(errors.password.message as TKey)}</p>
          )}
          <PasswordChecklist value={password ?? ""} />
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? t("auth.registering") : t("auth.registerButton")}
        </Button>
      </form>

      <p className="text-center text-xs text-muted-foreground mt-4">
        {t("auth.privacyPrefix")}{" "}
        <Link href="/privacy" className="text-accent underline">
          {t("auth.privacyLink")}
        </Link>
      </p>

      <p className="text-center text-sm text-muted-foreground mt-5">
        {t("auth.hasAccount")}{" "}
        <Link href="/login" className="text-accent hover:underline font-medium">
          {t("auth.loginLink")}
        </Link>
      </p>
    </>
  );
}
