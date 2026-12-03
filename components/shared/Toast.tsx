"use client";

import { useCivicEye } from "@/lib/store";
import { CloseIcon } from "./Icons";

export function ToastContainer() {
  const { toasts, dismissToast } = useCivicEye();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast-item ${
            toast.type === "error"
              ? "toast-error"
              : toast.type === "success"
              ? "toast-success"
              : ""
          }`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            style={{ color: "inherit", opacity: 0.8 }}
          >
            <CloseIcon size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
