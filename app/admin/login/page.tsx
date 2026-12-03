"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api-client";
import { ApiUser, useCivicEye } from "@/lib/store";
import { AuthSplitLayout } from "@/components/shared/AuthSplitLayout";
import { Button } from "@/components/shared/Button";
import { Modal } from "@/components/shared/Modal";
import { ArrowRightIcon } from "@/components/shared/Icons";

export default function AdminLoginPage() {
  const router = useRouter();
  const { loginWithTokens, addToast } = useCivicEye();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !email.includes("@")) {
      setError("Enter a valid administrator email address.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest<{
        user: ApiUser;
        access_token: string;
        refresh_token: string;
      }>("/admin/auth/login", {
        method: "POST",
        auth: false,
        body: JSON.stringify({ email: email.trim(), password, remember_me: rememberMe }),
      });

      await loginWithTokens(res.data.user, res.data.access_token, res.data.refresh_token);
      addToast(`Authenticated as ${res.data.user.full_name} (${res.data.user.role}).`, "success");
      router.push("/admin/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Administrator authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest("/auth/forgot-password", {
        method: "POST",
        auth: false,
        body: JSON.stringify({ email: resetEmail.trim() }),
      });
      addToast(res.message, "info");
      setForgotOpen(false);
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Unable to process request.", "error");
    }
  };

  return (
    <>
      <AuthSplitLayout
        eyebrow="CIVICEYE PUNJAB · ADMIN COMMAND"
        heading="ADMINISTRATION PORTAL."
        description="Monitor municipal operations, manage departments and staff, assign complaints, and oversee civic issue resolution."
        illustrationSrc="/assets/admin.png"
        illustrationAlt="CivicEye administrator reviewing Punjab analytics and municipal operations on a laptop"
      >
        <div>
          <h2 style={{ fontSize: "1.7rem", fontWeight: 900, color: "var(--forest-ink)" }}>
            Administrator Sign In
          </h2>
          <p style={{ color: "var(--slate)", fontSize: "0.92rem", marginTop: "6px" }}>
            Authenticate with your provisioned administrator credentials.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }} noValidate>
          <div className="field-group">
            <label htmlFor="admin-email" className="field-label">Administrator Email</label>
            <input id="admin-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>

          <div className="field-group">
            <label htmlFor="admin-pass" className="field-label">Password</label>
            <div style={{ display: "flex", gap: "8px" }}>
              <input
                id="admin-pass"
                type={showPassword ? "text" : "password"}
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Button type="button" variant="secondary" size="sm" onClick={() => setShowPassword((v) => !v)}>
                {showPassword ? "Hide" : "Show"}
              </Button>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "0.875rem" }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
              <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              <span>Remember session</span>
            </label>
            <button type="button" className="text-link" onClick={() => setForgotOpen(true)}>
              Forgot password?
            </button>
          </div>

          {error && <p className="field-error">{error}</p>}

          <Button type="submit" variant="primary" size="lg" disabled={loading}>
            {loading ? "Verifying..." : "Sign In to Admin Portal"}
            <ArrowRightIcon size={17} />
          </Button>
        </form>

        <div
          style={{
            borderTop: "1px solid var(--border-subtle)",
            paddingTop: "16px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            fontSize: "0.875rem",
            color: "var(--charcoal)",
          }}
        >
          <span>Not an administrator?</span>
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <Link href="/login" className="text-link">Citizen Login →</Link>
            <Link href="/authority/login" className="text-link">Staff Login →</Link>
          </div>
        </div>
      </AuthSplitLayout>

      <Modal open={forgotOpen} onClose={() => setForgotOpen(false)} title="Reset Administrator Password">
        <form onSubmit={handleForgot} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <input type="email" className="input" placeholder="admin@example.gov.in" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} required />
          <Button type="submit" variant="primary">Request Password Reset</Button>
        </form>
      </Modal>
    </>
  );
}
