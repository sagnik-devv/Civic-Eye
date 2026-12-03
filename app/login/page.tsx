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

export default function LoginPage() {
  const router = useRouter();
  const { loginWithTokens, addToast } = useCivicEye();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest<{
        user: ApiUser;
        access_token: string;
        refresh_token: string;
      }>("/auth/login", {
        method: "POST",
        auth: false,
        body: JSON.stringify({ email: email.trim(), password }),
      });

      await loginWithTokens(
        res.data.user,
        res.data.access_token,
        res.data.refresh_token
      );
      addToast(`Signed in as ${res.data.user.full_name}.`, "success");

      const role = res.data.user.role;
      if (role === "administrator" || role === "super_admin") {
        router.push("/admin/dashboard");
      } else if (role === "authority") {
        router.push("/authority/dashboard");
      } else {
        router.push("/dashboard");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest("/auth/forgot-password", {
        method: "POST",
        auth: false,
        body: JSON.stringify({ email: resetEmail.trim() }),
      });
      addToast(res.message, "info");
      setForgotOpen(false);
      setResetEmail("");
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Unable to process request.", "error");
    }
  };

  return (
    <>
      <AuthSplitLayout
        eyebrow="CIVICEYE PUNJAB · CITIZEN PORTAL"
        heading="MAKE YOUR CITY COUNT."
        description="Report civic hazards, track complaints, and follow verified resolutions."
        illustrationSrc="/assets/citizen.png"
        illustrationAlt="Citizen reporting a road pothole in Punjab using CivicEye mobile app"
      >
        <div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: 900, color: "var(--forest-ink)" }}>
            Sign in to CivicEye
          </h2>
          <p style={{ color: "var(--slate)", fontSize: "0.9375rem", marginTop: "6px" }}>
            Authenticate against the CivicEye Punjab backend.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }} noValidate>
          <div className="field-group">
            <label htmlFor="login-email" className="field-label">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              className="input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="login-password" className="field-label">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", fontSize: "0.875rem" }}>
            <button
              type="button"
              className="text-link"
              onClick={() => setForgotOpen(true)}
              style={{ fontSize: "0.875rem" }}
            >
              Forgot password?
            </button>
          </div>

          {error && <p className="field-error">{error}</p>}

          <Button type="submit" variant="primary" size="lg" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
            <ArrowRightIcon size={17} />
          </Button>
        </form>

        <p style={{ fontSize: "0.9rem", color: "var(--charcoal)", textAlign: "center" }}>
          New to CivicEye Punjab?{" "}
          <Link href="/register" className="text-link">
            Create a citizen account
          </Link>
        </p>

        <div
          style={{
            borderTop: "1px solid var(--border-subtle)",
            paddingTop: "14px",
            display: "flex",
            justifyContent: "center",
            gap: "14px",
            fontSize: "0.82rem",
            color: "var(--slate)",
          }}
        >
          <span>Official portals:</span>
          <Link href="/authority/login" className="text-link">Staff Login →</Link>
          <Link href="/admin/login" className="text-link">Admin Login →</Link>
        </div>
      </AuthSplitLayout>

      <Modal open={forgotOpen} onClose={() => setForgotOpen(false)} title="Reset Password">
        <form onSubmit={handleForgotSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <p style={{ fontSize: "0.9rem", color: "var(--charcoal)" }}>
            Enter the email address associated with your CivicEye account.
          </p>
          <input
            type="email"
            className="input"
            placeholder="you@example.com"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            required
          />
          <Button type="submit" variant="primary">
            Request Reset
          </Button>
        </form>
      </Modal>
    </>
  );
}
