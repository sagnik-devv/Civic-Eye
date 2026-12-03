"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api-client";
import { ApiUser, useCivicEye } from "@/lib/store";
import { AuthSplitLayout } from "@/components/shared/AuthSplitLayout";
import { Button } from "@/components/shared/Button";
import { ArrowRightIcon } from "@/components/shared/Icons";

export default function AuthorityStaffLoginPage() {
  const router = useRouter();
  const { loginWithTokens, addToast } = useCivicEye();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Enter your official staff email and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest<{
        user: ApiUser;
        access_token: string;
        refresh_token: string;
      }>("/authority/auth/login", {
        method: "POST",
        auth: false,
        body: JSON.stringify({ email: email.trim(), password }),
      });
      await loginWithTokens(res.data.user, res.data.access_token, res.data.refresh_token);
      addToast(`Welcome, ${res.data.user.full_name}.`, "success");
      router.push("/authority/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Staff authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      eyebrow="CIVICEYE PUNJAB · OFFICER PORTAL"
      heading="FIELD STAFF PORTAL."
      description="Accept assigned complaints, update repair progress, and upload resolution evidence."
      illustrationSrc="/assets/staff.png"
      illustrationAlt="Municipal field officer inspecting a road hazard with a tablet"
    >
      <div>
        <h2 style={{ fontSize: "1.7rem", fontWeight: 900, color: "var(--forest-ink)" }}>
          Authority Staff Sign In
        </h2>
        <p style={{ color: "var(--slate)", fontSize: "0.92rem", marginTop: "6px" }}>
          Use the credentials provisioned by your CivicEye administrator.
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }} noValidate>
        <div className="field-group">
          <label htmlFor="staff-email" className="field-label">Official Email</label>
          <input id="staff-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>

        <div className="field-group">
          <label htmlFor="staff-pass" className="field-label">Password</label>
          <div style={{ display: "flex", gap: "8px" }}>
            <input id="staff-pass" type={showPassword ? "text" : "password"} className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <Button type="button" variant="secondary" size="sm" onClick={() => setShowPassword((v) => !v)}>
              {showPassword ? "Hide" : "Show"}
            </Button>
          </div>
        </div>

        {error && <p className="field-error">{error}</p>}

        <Button type="submit" variant="primary" size="lg" disabled={loading}>
          {loading ? "Signing in..." : "Sign In to Staff Portal"}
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
        <span>Different role?</span>
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <Link href="/login" className="text-link">Citizen Login →</Link>
          <Link href="/admin/login" className="text-link">Admin Login →</Link>
        </div>
      </div>
    </AuthSplitLayout>
  );
}
