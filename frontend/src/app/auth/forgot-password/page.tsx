"use client";

import { Button, Input } from "@/components/common";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { apiClient, getApiError } from "@/lib/api-client";
import toast from "react-hot-toast";
import Link from "next/link";
import { ROUTES } from "@/hooks/useRouteProtection";

export default function ForgotPasswordPage() {
  const t = useTranslations();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await apiClient.requestPasswordReset(email.toLowerCase());
      toast.success(t("auth.resetLinkSent"));
      setSent(true);
    } catch (error) {
      toast.error(getApiError(error, t, "auth.resetLinkError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="mb-6">
        <h1 className="font-display text-5xl">
          {t("auth.resetPassword")}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {!sent ? t("auth.resetPasswordDescription") : ""}
        </p>
      </div>

      {!sent ? (
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label={t("auth.email")}
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("auth.emailPlaceholder")}
            autoComplete="username"
            disabled={loading}
            required
          />

          <Button type="submit" size="lg" fullWidth loading={loading}>
          {t("auth.sendResetLink")}
        </Button>
        </form>
      ) : (
        <div className="py-4">
          <div className="mb-4 text-primary">
            <svg
              className="w-16 h-16 "
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <p className="text-muted-foreground mb-6">
            {t("auth.resetLinkSent")}
          </p>
          <p className="text-sm text-muted-foreground">
            {t("auth.resetPasswordInstructions")}
          </p>
        </div>
      )}

      <div className="mt-6">
        <Link
          href={ROUTES.AUTH.LOGIN}
          className="text-sm text-primary hover:text-primary font-medium"
        >
          {t("auth.backToLogin")}
        </Link>
      </div>
    </>
  );
}
