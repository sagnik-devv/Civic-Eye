"use client";

import React, { useRef, useState } from "react";
import { Button } from "@/components/shared/Button";
import { CameraIcon, TrashIcon, UploadIcon } from "@/components/shared/Icons";

interface ImageUploaderProps {
  imageUrl: string;
  fileName: string;
  onSelect: (file: File, previewUrl: string) => void;
  onRemove: () => void;
}

export function ImageUploader({
  imageUrl,
  fileName,
  onSelect,
  onRemove,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const handleFile = (file: File) => {
    setError("");
    const valid = ["image/jpeg", "image/png", "image/webp"];
    if (!valid.includes(file.type)) {
      setError("Please upload a JPG, PNG, or WEBP image.");
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    onSelect(file, previewUrl);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {!imageUrl ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleFile(file);
          }}
          style={{
            border: `2px dashed ${dragging ? "var(--forest-ink)" : "var(--border-subtle)"}`,
            backgroundColor: dragging ? "var(--linen-mist)" : "var(--fog-light)",
            borderRadius: "var(--radius-lg)",
            padding: "44px 24px",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
            transition: "background-color 160ms, border-color 160ms",
          }}
        >
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "9999px",
              backgroundColor: "var(--lime-voltage)",
              color: "var(--forest-ink)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <UploadIcon size={24} />
          </div>
          <div>
            <p style={{ fontWeight: 700, color: "var(--forest-ink)", fontSize: "1.05rem" }}>
              Drag &amp; drop a civic issue photograph
            </p>
            <p style={{ color: "var(--slate)", fontSize: "0.875rem", marginTop: "4px" }}>
              Supports JPG, PNG, and WEBP up to 10MB (stored securely in AWS S3)
            </p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            style={{ display: "none" }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => inputRef.current?.click()}
          >
            <CameraIcon size={16} />
            Browse Files
          </Button>
        </div>
      ) : (
        <div
          className="card"
          style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}
        >
          <div
            style={{
              borderRadius: "var(--radius-md)",
              overflow: "hidden",
              maxHeight: "340px",
              backgroundColor: "var(--obsidian)",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt="Uploaded civic issue preview"
              style={{ width: "100%", maxHeight: "340px", objectFit: "contain" }}
            />
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--charcoal)" }}>
              {fileName}
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
              <TrashIcon size={15} />
              Remove Image
            </Button>
          </div>
        </div>
      )}

      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
