"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api-client";
import { ApiUser, useCivicEye } from "@/lib/store";
import { Logo } from "@/components/shared/Logo";
import { Button } from "@/components/shared/Button";
import { ArrowRightIcon } from "@/components/shared/Icons";

export default function RegisterPage() {
  const router = useRouter();
  const { districts, language, loginWithTokens, addToast } = useCivicEye();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{
        user: ApiUser;
        access_token: string;
        refresh_token: string;
      }>("/auth/register", {
        method: "POST",
        auth: false,
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim(),
          phone_number: phone.trim() || undefined,
          password,
          preferred_language: language,
          district_id: districtId || undefined,
        }),
      });

      await loginWithTokens(
        res.data.user,
        res.data.access_token,
        res.data.refresh_token
      );
      addToast("Citizen account registered.", "success");
      router.push("/report");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "var(--fog-light)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "32px 16px",
      }}
    >
      <div style={{ marginBottom: "24px" }}>
        <Logo />
      </div>

      <div className="card" style={{ width: "100%", maxWidth: "500px", padding: "32px" }}>
        <h1 style={{ fontSize: "1.65rem", fontWeight: 900, color: "var(--forest-ink)" }}>
          Create your CivicEye Punjab account
        </h1>
        <p style={{ color: "var(--slate)", fontSize: "0.92rem", marginTop: "6px", marginBottom: "22px" }}>
          Citizen registration. Authority accounts are provisioned by Punjab administrators.
        </p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "15px" }} noValidate>
          <div className="field-group">
            <label htmlFor="reg-name" className="field-label">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              className="input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="reg-email" className="field-label">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="grid-2" style={{ gap: "12px" }}>
            <div className="field-group">
              <label htmlFor="reg-phone" className="field-label">
                Phone Number (Optional)
              </label>
              <input
                id="reg-phone"
                type="tel"
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label htmlFor="reg-dist" className="field-label">
                Punjab District (Optional)
              </label>
              <select
                id="reg-dist"
                className="select"
                value={districtId}
                onChange={(e) => setDistrictId(e.target.value)}
              >
                <option value="">Select District</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.district_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid-2" style={{ gap: "12px" }}>
            <div className="field-group">
              <label htmlFor="reg-pass" className="field-label">
                Password (min 8 chars)
              </label>
              <input
                id="reg-pass"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="reg-confirm" className="field-label">
                Confirm Password
              </label>
              <input
                id="reg-confirm"
                type="password"
                className="input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {error && <p className="field-error">{error}</p>}

          <Button type="submit" variant="primary" size="lg" disabled={submitting} style={{ marginTop: "6px" }}>
            {submitting ? "Registering..." : "Create Citizen Account"}
            <ArrowRightIcon size={17} />
          </Button>
        </form>

        <p style={{ fontSize: "0.9rem", color: "var(--charcoal)", textAlign: "center", marginTop: "18px" }}>
          Already have an account?{" "}
          <Link href="/login" className="text-link">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
