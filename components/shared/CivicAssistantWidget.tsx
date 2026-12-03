"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, SparklesIcon } from "@/components/shared/Icons";
import { apiRequest } from "@/lib/api-client";
import { useCivicEye } from "@/lib/store";

interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  structured_payload?: {
    referenced_complaint_ids?: string[];
    suggested_next_steps?: string[];
    escalation_guidance?: string;
  } | null;
}

const LABELS = {
  en: {
    button: "AI Assistant",
    title: "CivicEye AI Assistant",
    subtitle: "Grounded in your real Punjab civic records",
    placeholder: "Ask about your complaint status, next steps, or escalation...",
    signInPrompt: "Please sign in to ask the AI Assistant about your complaints.",
    signInCta: "Sign In",
    empty: "Ask me about your reported complaints, resolution stages, or how to report an issue in Punjab.",
  },
  pa: {
    button: "AI ਸਹਾਇਕ",
    title: "CivicEye AI ਸਹਾਇਕ",
    subtitle: "ਤੁਹਾਡੀਆਂ ਅਸਲ ਪੰਜਾਬ ਸ਼ਿਕਾਇਤਾਂ 'ਤੇ ਆਧਾਰਿਤ",
    placeholder: "ਆਪਣੀ ਸ਼ਿਕਾਇਤ ਦੀ ਸਥਿਤੀ ਜਾਂ ਅਗਲੇ ਕਦਮਾਂ ਬਾਰੇ ਪੁੱਛੋ...",
    signInPrompt: "ਆਪਣੀਆਂ ਸ਼ਿਕਾਇਤਾਂ ਬਾਰੇ ਪੁੱਛਣ ਲਈ ਕਿਰਪਾ ਕਰਕੇ ਸਾਈਨ ਇਨ ਕਰੋ।",
    signInCta: "ਸਾਈਨ ਇਨ",
    empty: "ਆਪਣੀਆਂ ਦਰਜ ਸ਼ਿਕਾਇਤਾਂ ਜਾਂ ਪੰਜਾਬ ਵਿੱਚ ਸਮੱਸਿਆ ਰਿਪੋਰਟ ਕਰਨ ਬਾਰੇ ਪੁੱਛੋ।",
  },
  hi: {
    button: "AI सहायक",
    title: "CivicEye AI सहायक",
    subtitle: "आपकी वास्तविक पंजाब शिकायतों पर आधारित",
    placeholder: "अपनी शिकायत की स्थिति या अगले कदमों के बारे में पूछें...",
    signInPrompt: "अपनी शिकायतों के बारे में पूछने के लिए कृपया साइन इन करें।",
    signInCta: "साइन इन",
    empty: "अपनी दर्ज शिकायतों, समाधान चरणों या समस्या रिपोर्ट करने के बारे में पूछें।",
  },
};

export function CivicAssistantWidget() {
  const { user, language, addToast } = useCivicEye();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const l = LABELS[language] || LABELS.en;

  useEffect(() => {
    if (!open || !user) return;
    let cancelled = false;
    apiRequest<{
      conversation: { id: string } | null;
      messages: AssistantMessage[];
    }>("/ai/assistant/history")
      .then((res) => {
        if (cancelled) return;
        if (res.data.conversation?.id) setConversationId(res.data.conversation.id);
        if (Array.isArray(res.data.messages)) setMessages(res.data.messages);
      })
      .catch(() => {
        // Silent fallback if history is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [open, user]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, open]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending || !user) return;

    const tempId = `temp-${Date.now()}`;
    setMessages((prev) => [...prev, { id: tempId, role: "user", content: trimmed }]);
    setInput("");
    setSending(true);

    try {
      const res = await apiRequest<{
        conversation_id: string;
        assistant_message: AssistantMessage;
      }>("/ai/assistant", {
        method: "POST",
        body: JSON.stringify({
          message: trimmed,
          language,
          conversation_id: conversationId,
        }),
      });
      setConversationId(res.data.conversation_id);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempId),
        { id: `u-${Date.now()}`, role: "user", content: trimmed },
        res.data.assistant_message,
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "AI Assistant is temporarily unavailable.";
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: msg,
        },
      ]);
      addToast(msg, "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="civic-assistant-fab"
      style={{
        position: "fixed",
        right: "1.25rem",
        bottom: "1.25rem",
        zIndex: 90,
      }}
    >
      {open ? (
        <div
          role="dialog"
          aria-label={l.title}
          style={{
            width: "min(390px, calc(100vw - 2rem))",
            height: "min(540px, calc(100vh - 3rem))",
            backgroundColor: "#ffffff",
            border: "1px solid #d4dcd0",
            borderRadius: "20px",
            boxShadow: "0 20px 45px rgba(22, 51, 0, 0.22)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              backgroundColor: "#163300",
              color: "#ffffff",
              padding: "0.9rem 1.1rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.75rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: "10px",
                  backgroundColor: "#9fe870",
                  color: "#163300",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <SparklesIcon size={18} />
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{l.title}</div>
                <div style={{ fontSize: "0.72rem", color: "#cfe5c4" }}>{l.subtitle}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI Assistant"
              style={{
                background: "transparent",
                border: "none",
                color: "#ffffff",
                cursor: "pointer",
                padding: "4px",
                fontWeight: 700,
                fontSize: "1rem",
              }}
            >
              ✕
            </button>
          </div>

          {!user ? (
            <div
              style={{
                flex: 1,
                padding: "1.5rem",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                gap: "1rem",
              }}
            >
              <SparklesIcon size={32} />
              <p style={{ color: "#33412b", fontSize: "0.9rem", margin: 0 }}>{l.signInPrompt}</p>
              <Link href="/login" className="btn btn-primary" onClick={() => setOpen(false)}>
                {l.signInCta}
              </Link>
            </div>
          ) : (
            <>
              <div
                ref={scrollRef}
                style={{
                  flex: 1,
                  padding: "1rem",
                  overflowY: "auto",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.75rem",
                  backgroundColor: "#f8fbf6",
                }}
              >
                {messages.length === 0 && (
                  <div
                    style={{
                      padding: "0.9rem",
                      borderRadius: "12px",
                      backgroundColor: "#e2f6d5",
                      color: "#163300",
                      fontSize: "0.85rem",
                      lineHeight: 1.45,
                    }}
                  >
                    {l.empty}
                  </div>
                )}

                {messages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                      maxWidth: "85%",
                      padding: "0.7rem 0.9rem",
                      borderRadius: "14px",
                      backgroundColor: m.role === "user" ? "#163300" : "#ffffff",
                      color: m.role === "user" ? "#ffffff" : "#163300",
                      border: m.role === "user" ? "none" : "1px solid #d9e4d3",
                      fontSize: "0.86rem",
                      lineHeight: 1.45,
                    }}
                  >
                    <div style={{ whiteSpace: "pre-wrap" }}>{m.content}</div>
                    {m.role === "assistant" &&
                      m.structured_payload?.suggested_next_steps &&
                      m.structured_payload.suggested_next_steps.length > 0 && (
                        <ul
                          style={{
                            margin: "0.5rem 0 0",
                            paddingLeft: "1.1rem",
                            fontSize: "0.78rem",
                            color: "#2c4c14",
                          }}
                        >
                          {m.structured_payload.suggested_next_steps.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ul>
                      )}
                  </div>
                ))}

                {sending && (
                  <div
                    style={{
                      alignSelf: "flex-start",
                      padding: "0.6rem 0.85rem",
                      borderRadius: "12px",
                      backgroundColor: "#ffffff",
                      border: "1px solid #d9e4d3",
                      fontSize: "0.82rem",
                      color: "#4a5f3b",
                    }}
                  >
                    Preparing response...
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSend}
                style={{
                  padding: "0.75rem",
                  borderTop: "1px solid #e2e8dd",
                  display: "flex",
                  gap: "0.5rem",
                  backgroundColor: "#ffffff",
                }}
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={l.placeholder}
                  className="input"
                  style={{ flex: 1, fontSize: "0.85rem", padding: "0.55rem 0.75rem" }}
                  disabled={sending}
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="btn btn-primary"
                  style={{ padding: "0.55rem 0.85rem", borderRadius: "10px" }}
                  aria-label="Send message"
                >
                  <ArrowRightIcon size={16} />
                </button>
              </form>
            </>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
            backgroundColor: "#163300",
            color: "#9fe870",
            border: "2px solid #9fe870",
            borderRadius: "999px",
            padding: "0.7rem 1.15rem",
            fontWeight: 700,
            fontSize: "0.88rem",
            cursor: "pointer",
            boxShadow: "0 10px 24px rgba(22, 51, 0, 0.28)",
          }}
        >
          <SparklesIcon size={17} />
          <span>{l.button}</span>
        </button>
      )}
    </div>
  );
}
