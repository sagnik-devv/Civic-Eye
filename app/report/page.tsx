"use client";

import React, { Suspense, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiRequest } from "@/lib/api-client";
import { CATEGORY_META } from "@/lib/constants";
import { PUNJAB_CENTER, PUNJAB_DISTRICTS } from "@/lib/data/punjab-districts";
import { ApiComplaint, useCivicEye } from "@/lib/store";
import { IssueCategory } from "@/lib/types";
import { AnnouncementBar } from "@/components/shared/AnnouncementBar";
import { Navbar } from "@/components/shared/Navbar";
import { Footer } from "@/components/shared/Footer";
import { Button } from "@/components/shared/Button";
import { EmptyState } from "@/components/shared/EmptyState";
import { ImageUploader } from "@/components/citizen/ImageUploader";
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  CheckIcon,
  MapPinIcon,
} from "@/components/shared/Icons";

const MapView = dynamic(
  () => import("@/components/maps/MapView").then((m) => m.MapView),
  {
    ssr: false,
    loading: () => <div className="skeleton" style={{ height: "320px", width: "100%" }} />,
  }
);

const CATEGORIES = Object.keys(CATEGORY_META) as IssueCategory[];
const SEVERITIES = ["low", "medium", "high", "critical"] as const;

interface GeminiResponseData {
  model_name: string;
  analysis: {
    is_civic_issue?: boolean;
    category: string;
    subcategory: string;
    description: string;
    severity: "low" | "medium" | "high" | "critical";
    severity_reason?: string;
    confidence_score: number;
    recommended_department: string;
    recommended_action: string;
    safety_concern: string;
    safety_concerns?: string[];
    image_quality?: string;
    citizen_summary?: string;
    additional_evidence_required?: string[];
    language_detected: string;
  };
}

interface DuplicateMatch {
  id: string;
  complaint_number: string;
  title: string;
  category: string;
  severity: string;
  status: string;
  locality: string | null;
  distance_meters: number | null;
}

function ReportIssueContent() {
  const searchParams = useSearchParams();
  const initialDistrictParam = searchParams.get("district") || "";

  const { user, districts, language, t, refreshComplaints, addToast } = useCivicEye();

  const [step, setStep] = useState(1);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<GeminiResponseData | null>(null);

  const defaultDist = useMemo(() => {
    if (districts.length === 0) return null;
    return (
      districts.find(
        (d) => d.district_name.toLowerCase() === initialDistrictParam.toLowerCase()
      ) || districts[0]
    );
  }, [districts, initialDistrictParam]);

  const [districtId, setDistrictId] = useState("");
  const effectiveDistrictId = districtId || defaultDist?.id || "";
  const selectedDistrictObj = districts.find((d) => d.id === effectiveDistrictId);
  const geoRef = PUNJAB_DISTRICTS.find(
    (d) => d.name.toLowerCase() === (selectedDistrictObj?.district_name || "").toLowerCase()
  );

  const [latitude, setLatitude] = useState<number>(geoRef?.latitude || PUNJAB_CENTER[0]);
  const [longitude, setLongitude] = useState<number>(geoRef?.longitude || PUNJAB_CENTER[1]);
  const [locality, setLocality] = useState("");
  const [wardNumber, setWardNumber] = useState("");
  const [address, setAddress] = useState("");

  const [category, setCategory] = useState<string>("Road Damage");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<"low" | "medium" | "high" | "critical">("medium");

  const [submitting, setSubmitting] = useState(false);
  const [submittedComplaint, setSubmittedComplaint] = useState<ApiComplaint | null>(null);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [duplicateMatches, setDuplicateMatches] = useState<DuplicateMatch[]>([]);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);
  const [duplicateConfirmed, setDuplicateConfirmed] = useState(false);
  const [locating, setLocating] = useState(false);

  if (!user) {
    return (
      <div className="container" style={{ maxWidth: "680px" }}>
        <EmptyState
          title="Sign in required to submit a complaint"
          description="Sign in to your CivicEye account to submit a report and track official status updates."
          actionLabel={t.nav.signIn}
          actionHref="/login"
        />
      </div>
    );
  }

  const compressImageForAi = (file: File): Promise<Blob> => {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxDim = 1024;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => resolve(blob || file),
          "image/jpeg",
          0.8
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(file);
      };
      img.src = url;
    });
  };

  const runGeminiAnalysis = async () => {
    setAiError(null);
    setAnalyzing(true);
    try {
      const form = new FormData();
      if (imageFile) {
        const compressed = await compressImageForAi(imageFile);
        form.append("image", compressed, "issue.jpg");
      }
      form.append(
        "description",
        description.trim() || title.trim() || "Analyse this civic infrastructure issue."
      );
      form.append("language", language);

      const res = await apiRequest<GeminiResponseData>("/ai/analyse", {
        method: "POST",
        body: form,
      });
      setAiResult(res.data);
      if (res.data.analysis.category) setCategory(res.data.analysis.category);
      if (res.data.analysis.severity) setSeverity(res.data.analysis.severity);
      if (!description && res.data.analysis.description) {
        setDescription(res.data.analysis.description);
      }
      addToast("AI issue assessment completed.", "success");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "AI assessment is temporarily unavailable. You can still submit your complaint manually.";
      setAiError(msg);
      addToast(msg, "error");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      addToast("Geolocation is not supported by your browser.", "error");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        setLatitude(lat);
        setLongitude(lng);

        // Match nearest Punjab district
        let nearest = PUNJAB_DISTRICTS[0];
        let bestDistSq = Infinity;
        for (const d of PUNJAB_DISTRICTS) {
          const dSq = (d.latitude - lat) ** 2 + (d.longitude - lng) ** 2;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            nearest = d;
          }
        }
        const matchedDbDistrict = districts.find(
          (d) => d.district_name.toLowerCase() === nearest.name.toLowerCase()
        );
        if (matchedDbDistrict) {
          setDistrictId(matchedDbDistrict.id);
        }

        const inPunjab = lat >= 29.4 && lat <= 32.7 && lng >= 73.7 && lng <= 77.0;
        addToast(
          inPunjab
            ? `GPS pin set (${lat}, ${lng}) · Nearest district: ${nearest.name}.`
            : `GPS pin set (${lat}, ${lng}). Adjust pin or district if reporting for Punjab.`,
          "success"
        );
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        const msg =
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied. Click or drag the pin on the map."
            : "Could not acquire GPS fix. Click or drag the pin on the map.";
        addToast(msg, "info");
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleVoiceInput = async () => {
    if (typeof window === "undefined") return;

    // Stop active recording -> triggers onstop transcription
    if (listening && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setListening(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      addToast("Microphone recording is not supported in this browser. Please type your description.", "info");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size < 500) {
          addToast("No speech was recorded. Please try speaking a little longer.", "info");
          return;
        }

        setTranscribing(true);
        try {
          const ext = mimeType.includes("mp4") ? "mp4" : "webm";
          const form = new FormData();
          form.append("audio", blob, `voice-report.${ext}`);
          form.append("language", language);

          const res = await apiRequest<{ transcript: string }>("/ai/transcribe", {
            method: "POST",
            body: form,
          });
          const text = (res.data.transcript || "").trim();
          if (text) {
            setDescription((prev) => (prev ? `${prev.trim()} ${text}` : text));
            addToast("Voice transcript added. Please review and edit before submitting.", "success");
          } else {
            addToast("No speech could be detected in the recording.", "info");
          }
        } catch (err) {
          addToast(
            err instanceof Error ? err.message : "Could not transcribe voice recording. Please try again.",
            "error"
          );
        } finally {
          setTranscribing(false);
        }
      };

      recorder.start();
      setListening(true);
      addToast("Recording started. Speak clearly, then click 'Stop & Transcribe'.", "info");
    } catch {
      setListening(false);
      addToast("Microphone permission was denied. Allow mic access in your browser or type manually.", "info");
    }
  };

  const isBlockedLowSeverity = aiResult?.analysis?.severity === "low";

  const goNext = async () => {
    setError("");
    if (step === 1) {
      setStep(2);
      if (!aiResult && !analyzing) {
        void runGeminiAnalysis();
      }
      return;
    }
    if (step === 2 && isBlockedLowSeverity) {
      setError("Low-severity issues cannot be submitted. Go back to upload a valid civic hazard photo.");
      return;
    }
    if (step === 3 && !effectiveDistrictId) {
      setError("Please select a Punjab district.");
      return;
    }
    if (step === 4) {
      if (title.trim().length < 5) {
        setError("Issue title must be at least 5 characters.");
        return;
      }
      if (description.trim().length < 10) {
        setError("Description must be at least 10 characters.");
        return;
      }
      setCheckingDuplicates(true);
      setDuplicateConfirmed(false);
      try {
        const dupRes = await apiRequest<{
          has_potential_duplicates: boolean;
          matches: DuplicateMatch[];
        }>("/ai/detect-duplicates", {
          method: "POST",
          body: JSON.stringify({
            district_id: effectiveDistrictId,
            category,
            description: description.trim(),
            locality: locality.trim() || undefined,
            latitude,
            longitude,
          }),
        });
        setDuplicateMatches(dupRes.data.matches || []);
      } catch {
        setDuplicateMatches([]);
      } finally {
        setCheckingDuplicates(false);
      }
    }
    setStep((s) => Math.min(5, s + 1));
  };

  const handleSubmitReport = async () => {
    if (isBlockedLowSeverity) {
      setError("Low-severity issues cannot be submitted.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const createRes = await apiRequest<{ complaint: ApiComplaint }>("/complaints", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          original_description: description.trim(),
          preferred_language: language,
          category,
          severity,
          priority: severity,
          district_id: effectiveDistrictId,
          locality: locality.trim() || undefined,
          ward_number: wardNumber.trim() || undefined,
          complete_address: address.trim() || undefined,
          latitude,
          longitude,
          submit_immediately: false,
        }),
      });

      const created = createRes.data.complaint;

      if (imageFile) {
        const imgForm = new FormData();
        imgForm.append("file", imageFile);
        imgForm.append("image_type", "evidence");
        try {
          await apiRequest(`/complaints/${created.id}/images`, {
            method: "POST",
            body: imgForm,
          });
        } catch (imgErr) {
          addToast(
            imgErr instanceof Error
              ? `Complaint saved as draft, but photo upload failed: ${imgErr.message}`
              : "Photo upload failed.",
            "error"
          );
        }
      }

      const subRes = await apiRequest<{ complaint: ApiComplaint }>(
        `/complaints/${created.id}/submit`,
        { method: "POST" }
      );
      setSubmittedComplaint(subRes.data.complaint);
      await refreshComplaints();
      addToast(`Complaint ${subRes.data.complaint.complaint_number} submitted!`, "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit complaint.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: "920px" }}>
      <div style={{ marginBottom: "28px" }}>
        <span className="eyebrow">{t.report.eyebrow}</span>
        <h1 className="display-section" style={{ marginTop: "8px", fontSize: "clamp(2rem, 4vw, 3rem)" }}>
          {t.report.title}
        </h1>
        <p className="text-muted" style={{ marginTop: "8px" }}>
          {t.report.subtitle}
        </p>
      </div>

      <div className="report-stepper">
        {t.report.steps.map((label, idx) => {
          const stepNum = idx + 1;
          const completed = submittedComplaint !== null || step > stepNum;
          const current = submittedComplaint === null && step === stepNum;
          return (
            <div
              key={label}
              className="report-step-pill"
              style={{
                backgroundColor: current
                  ? "var(--forest-ink)"
                  : completed
                  ? "var(--lime-voltage)"
                  : "var(--paper)",
                color: current ? "#ffffff" : "var(--forest-ink)",
              }}
            >
              {completed ? <CheckIcon size={14} /> : <span>{stepNum}.</span>}
              <span>{label}</span>
            </div>
          );
        })}
      </div>

      <div className="card" style={{ padding: "clamp(20px, 4vw, 36px)" }}>
        {submittedComplaint ? (
          <div style={{ textAlign: "center", paddingBlock: "20px", display: "flex", flexDirection: "column", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "9999px",
                backgroundColor: "var(--lime-voltage)",
                color: "var(--forest-ink)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CheckCircleIcon size={32} />
            </div>
            <span className="badge status-resolved">{submittedComplaint.status}</span>
            <h2 style={{ fontSize: "1.75rem", fontWeight: 900, color: "var(--forest-ink)" }}>
              {t.report.confirmedTitle}: {submittedComplaint.complaint_number}
            </h2>
            <div className="card-fog" style={{ width: "100%", maxWidth: "520px", textAlign: "left", display: "grid", gap: "8px", fontSize: "0.92rem" }}>
              <div><strong>Issue:</strong> {submittedComplaint.category}</div>
              <div><strong>Location:</strong> {submittedComplaint.district_name || "Punjab"}</div>
              <div><strong>Department:</strong> {submittedComplaint.assigned_department_name || "Pending Department Routing"}</div>
              {submittedComplaint.assigned_staff_name ? (
                <>
                  <div><strong>Assigned To:</strong> {submittedComplaint.assigned_staff_name}</div>
                  <div><strong>Designation:</strong> {submittedComplaint.assigned_staff_designation || "Assigned Officer"}</div>
                  <div><strong>Assignment Status:</strong> Assigned</div>
                </>
              ) : (
                <div>
                  <strong>Assignment Status:</strong> Awaiting Assignment — Your complaint has been received and is awaiting assignment to an eligible officer.
                </div>
              )}
              <div><strong>Current Status:</strong> {submittedComplaint.status}</div>
            </div>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "8px" }}>
              <Button href={`/my-reports/${submittedComplaint.id}`} variant="primary">
                {t.report.trackDetails}
                <ArrowRightIcon size={16} />
              </Button>
              <Button href="/my-reports" variant="secondary">
                {t.report.viewMyReports}
              </Button>
            </div>
          </div>
        ) : (
          <>
            {step === 1 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                  {t.report.step1Title}
                </h2>
                <ImageUploader
                  imageUrl={imagePreview}
                  fileName={imageFile?.name || ""}
                  onSelect={(file, previewUrl) => {
                    setImageFile(file);
                    setImagePreview(previewUrl);
                    setAiResult(null);
                    setAiError(null);
                  }}
                  onRemove={() => {
                    setImageFile(null);
                    setImagePreview("");
                    setAiResult(null);
                    setAiError(null);
                  }}
                />
              </div>
            )}

            {step === 2 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                  <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                    {t.report.step2Title}
                  </h2>
                  {analyzing && (
                    <span className="badge status-ai-analysed">Analysing automatically...</span>
                  )}
                </div>

                {analyzing && (
                  <div className="card-fog" style={{ fontSize: "0.9rem", color: "var(--forest-ink)", fontWeight: 600 }}>
                    Scanning uploaded evidence and assessing severity...
                  </div>
                )}

                {isBlockedLowSeverity && (
                  <div
                    style={{
                      backgroundColor: "#fdeced",
                      border: "1.5px solid var(--alarm-red)",
                      borderRadius: "var(--radius-md)",
                      padding: "14px 16px",
                      color: "#7a1116",
                      fontSize: "0.9rem",
                      fontWeight: 600,
                    }}
                  >
                    <strong>Submission Blocked — Low Severity Detected:</strong> This issue was assessed as{" "}
                    <strong>LOW</strong> severity and cannot be submitted. Please go back and upload clearer evidence of an actionable civic hazard.
                  </div>
                )}

                {aiError && (
                  <div
                    style={{
                      backgroundColor: "#fdeced",
                      border: "1px solid var(--alarm-red)",
                      borderRadius: "var(--radius-md)",
                      padding: "12px 14px",
                      color: "#7a1116",
                      fontSize: "0.875rem",
                    }}
                  >
                    {aiError} You can continue and submit your complaint manually without AI analysis.
                  </div>
                )}

                {aiResult && (
                  <div className="card-fog" style={{ display: "grid", gap: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", fontWeight: 800, color: "var(--forest-ink)" }}>
                      <span>Category: {aiResult.analysis.category} · Severity: {aiResult.analysis.severity.toUpperCase()}</span>
                      <span>Confidence: {aiResult.analysis.confidence_score}% · Image: {aiResult.analysis.image_quality || "clear"}</span>
                    </div>
                    {aiResult.analysis.is_civic_issue === false && (
                      <div style={{ color: "#9a3412", fontSize: "0.85rem", fontWeight: 600 }}>
                        Note: This submission may not appear to be a civic issue. Please verify before submitting.
                      </div>
                    )}
                    <p style={{ fontSize: "0.9rem" }}>{aiResult.analysis.citizen_summary || aiResult.analysis.description}</p>
                    {aiResult.analysis.severity_reason && (
                      <p style={{ fontSize: "0.84rem", color: "#374151" }}>
                        <strong>Severity Reason:</strong> {aiResult.analysis.severity_reason}
                      </p>
                    )}
                    {(aiResult.analysis.safety_concerns?.length || aiResult.analysis.safety_concern) && (
                      <p style={{ fontSize: "0.84rem", color: "#991b1b" }}>
                        <strong>Safety Concerns:</strong>{" "}
                        {aiResult.analysis.safety_concerns?.join("; ") || aiResult.analysis.safety_concern}
                      </p>
                    )}
                    {aiResult.analysis.recommended_action && (
                      <p style={{ fontSize: "0.85rem", color: "var(--spruce)", fontWeight: 600 }}>
                        Recommended Action: {aiResult.analysis.recommended_action}
                      </p>
                    )}
                  </div>
                )}

                <div className="field-group" style={{ maxWidth: "340px" }}>
                  <label htmlFor="override-cat" className="field-label">
                    Issue Category
                  </label>
                  <select
                    id="override-cat"
                    className="select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {t.categories.names[c]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {step === 3 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                  <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                    {t.report.step3Title}
                  </h2>
                  <Button type="button" variant="secondary" size="sm" disabled={locating} onClick={handleUseCurrentLocation}>
                    <MapPinIcon size={15} />
                    {locating ? "Detecting GPS..." : t.report.useCurrentLocation}
                  </Button>
                </div>

                <div className="grid-3" style={{ gap: "12px" }}>
                  <div className="field-group">
                    <label htmlFor="pb-district" className="field-label">
                      {t.report.districtLabel}
                    </label>
                    <select
                      id="pb-district"
                      className="select"
                      value={effectiveDistrictId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setDistrictId(nextId);
                        const distObj = districts.find((d) => d.id === nextId);
                        const ref = PUNJAB_DISTRICTS.find(
                          (d) => d.name.toLowerCase() === (distObj?.district_name || "").toLowerCase()
                        );
                        if (ref) {
                          setLatitude(ref.latitude);
                          setLongitude(ref.longitude);
                        }
                      }}
                    >
                      {districts.length === 0 && <option value="">No districts loaded</option>}
                      {districts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.district_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field-group">
                    <label htmlFor="pb-locality" className="field-label">
                      Locality / Area
                    </label>
                    <input
                      id="pb-locality"
                      type="text"
                      className="input"
                      value={locality}
                      onChange={(e) => setLocality(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label htmlFor="pb-ward" className="field-label">
                      {t.report.wardLabel}
                    </label>
                    <input
                      id="pb-ward"
                      type="text"
                      className="input"
                      value={wardNumber}
                      onChange={(e) => setWardNumber(e.target.value)}
                    />
                  </div>
                </div>

                <MapView
                  center={[latitude, longitude]}
                  zoom={12}
                  height="300px"
                  interactive
                  selectedLocation={[latitude, longitude]}
                  onLocationSelect={(lat, lng) => {
                    setLatitude(lat);
                    setLongitude(lng);
                  }}
                />

                <div className="field-group">
                  <label htmlFor="addr-input" className="field-label">
                    {t.report.addressLabel}
                  </label>
                  <input
                    id="addr-input"
                    type="text"
                    className="input"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
              </div>
            )}

            {step === 4 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                  {t.report.step4Title}
                </h2>

                <div className="field-group">
                  <label htmlFor="issue-title" className="field-label">
                    {t.report.titleLabel}
                  </label>
                  <input
                    id="issue-title"
                    type="text"
                    className="input"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                    <label htmlFor="issue-desc" className="field-label" style={{ marginBottom: 0 }}>
                      {t.report.descLabel}
                    </label>
                    <button
                      type="button"
                      onClick={handleVoiceInput}
                      disabled={transcribing}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "5px 10px",
                        borderRadius: "8px",
                        border: "1px solid var(--border-subtle)",
                        backgroundColor: listening ? "var(--lime-voltage)" : "var(--paper)",
                        color: "var(--forest-ink)",
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        cursor: transcribing ? "wait" : "pointer",
                      }}
                    >
                      {transcribing
                        ? "Transcribing..."
                        : listening
                        ? "⏹ Stop & Transcribe"
                        : "🎙 Voice Input"}
                    </button>
                  </div>
                  <textarea
                    id="issue-desc"
                    rows={4}
                    className="textarea"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <span className="field-label">{t.report.severityLabel}</span>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: "10px" }}>
                    {SEVERITIES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSeverity(s)}
                        style={{
                          padding: "10px 12px",
                          borderRadius: "var(--radius-md)",
                          border: `1.5px solid ${severity === s ? "var(--forest-ink)" : "var(--border-subtle)"}`,
                          backgroundColor: severity === s ? "var(--lime-voltage)" : "var(--paper)",
                          fontWeight: 700,
                          color: "var(--forest-ink)",
                          textTransform: "capitalize",
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 5 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--forest-ink)" }}>
                  {t.report.step5Title}
                </h2>
                {checkingDuplicates && (
                  <div style={{ fontSize: "0.86rem", color: "#4b5563" }}>
                    Checking for similar complaints nearby...
                  </div>
                )}
                {duplicateMatches.length > 0 && !duplicateConfirmed && (
                  <div
                    style={{
                      backgroundColor: "#fef3c7",
                      border: "1px solid #f59e0b",
                      borderRadius: "var(--radius-md)",
                      padding: "14px",
                      display: "grid",
                      gap: "10px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 800, color: "#92400e" }}>
                      <AlertTriangleIcon size={18} />
                      <span>We found {duplicateMatches.length} similar complaint(s) near this location</span>
                    </div>
                    <div style={{ display: "grid", gap: "8px" }}>
                      {duplicateMatches.map((m) => (
                        <div
                          key={m.id}
                          style={{
                            backgroundColor: "#ffffff",
                            padding: "10px 12px",
                            borderRadius: "8px",
                            border: "1px solid #fde68a",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "10px",
                            flexWrap: "wrap",
                          }}
                        >
                          <div style={{ fontSize: "0.84rem" }}>
                            <strong>{m.complaint_number}</strong> · {m.title} ({m.status})
                            {m.distance_meters !== null ? ` · ${m.distance_meters}m away` : ""}
                          </div>
                          <Link href={`/my-reports/${m.id}`} className="btn btn-secondary" style={{ padding: "4px 10px", fontSize: "0.78rem" }}>
                            View
                          </Link>
                        </div>
                      ))}
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => setDuplicateConfirmed(true)}
                        className="btn btn-secondary"
                        style={{ padding: "6px 12px", fontSize: "0.82rem" }}
                      >
                        This is a different issue — continue submitting
                      </button>
                    </div>
                  </div>
                )}
                <div className="card-fog" style={{ display: "grid", gap: "10px" }}>
                  <div><strong>Title:</strong> {title}</div>
                  <div><strong>Category:</strong> {category} · <strong>Severity:</strong> {severity}</div>
                  <div><strong>District:</strong> {selectedDistrictObj?.district_name || "Punjab"}</div>
                  <div><strong>Coordinates:</strong> {latitude.toFixed(4)}, {longitude.toFixed(4)}</div>
                  <div><strong>Description:</strong> {description}</div>
                </div>
              </div>
            )}

            {error && (
              <p className="field-error" style={{ marginTop: "14px" }}>
                {error}
              </p>
            )}

            <div
              style={{
                marginTop: "28px",
                paddingTop: "20px",
                borderTop: "1px solid var(--fog)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <Button
                type="button"
                variant="secondary"
                disabled={step === 1 || submitting}
                onClick={() => {
                  setError("");
                  setStep((s) => Math.max(1, s - 1));
                }}
              >
                {t.common.back}
              </Button>

              {step < 5 ? (
                <Button
                  type="button"
                  variant="primary"
                  disabled={analyzing || (step >= 2 && isBlockedLowSeverity)}
                  onClick={goNext}
                >
                  {t.common.continue}
                  <ArrowRightIcon size={16} />
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  disabled={submitting || isBlockedLowSeverity}
                  onClick={handleSubmitReport}
                >
                  {submitting ? t.common.submitting : t.common.submitReport}
                  <CheckIcon size={16} />
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function ReportIssuePage() {
  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main className="section" style={{ backgroundColor: "var(--fog-light)", minHeight: "80vh", paddingBottom: "96px" }}>
        <Suspense fallback={<div className="container">Loading...</div>}>
          <ReportIssueContent />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
