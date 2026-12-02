"use client";

import { Button, Input } from "@/components/common";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { apiClient, getApiError } from "@/lib/api-client";
import toast from "react-hot-toast";
import Link from "next/link";
import { ROUTES } from "@/hooks/useRouteProtection";

// Landing page of the link in the password reset email (?token=...).
function ResetPasswordForm() {
  const t = useTranslations();
  const router = useRouter();
  const token = useSearchParams().get("token");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error(t("auth.passwordMismatch"));
      return;
    }

    setLoading(true);
    try {
      await apiClient.resetPassword(token!, password);
      toast.success(t("auth.passwordResetSuccess"));
      router.push(ROUTES.AUTH.LOGIN);
    } catch (error) {
      toast.error(getApiError(error, t, "auth.passwordResetError"));
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <p className="text-center text-muted-foreground">
        {t("auth.resetLinkMissing")}{" "}
        <Link href={ROUTES.AUTH.FORGOT_PASSWORD} className="text-primary font-medium">
          {t("auth.forgotPassword")}
        </Link>
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
      <Input
        label={t("auth.newPassword")}
        revealable
        id="password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="new-password"
        disabled={loading}
        required
        minLength={8}
      />
      <Input
        label={t("auth.confirmPassword")}
        revealable
        id="confirmPassword"
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        autoComplete="new-password"
        disabled={loading}
        required
        minLength={8}
      />
      <Button type="submit" size="lg" fullWidth loading={loading}>
        {t("auth.resetPasswordButton")}
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  const t = useTranslations();

  return (
    <>
      <div className="mb-6">
        <h3 className="text-2xl font-bold text-center">{t("auth.resetPassword")}</h3>
        <p className="text-sm text-muted-foreground text-center mt-2">
          {t("auth.setNewPassword")}
        </p>
      </div>

      {/* useSearchParams needs a Suspense boundary to prerender */}
      <Suspense>
        <ResetPasswordForm />
      </Suspense>

      <div className="mt-6 text-center">
        <Link href={ROUTES.AUTH.LOGIN} className="text-sm text-primary font-medium">
          {t("auth.backToLogin")}
        </Link>
      </div>
    </>
  );
}
