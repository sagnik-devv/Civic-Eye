"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  apiRequest,
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
} from "./api-client";
import { getDictionary } from "./i18n";
import type { TranslationDict } from "./i18n/en";
import { Language, ToastMessage } from "./types";

const STORAGE_LANG_KEY = "civiceye_lang_v1";

export interface ApiUser {
  id: string;
  full_name: string;
  email: string;
  phone_number?: string | null;
  role: "citizen" | "authority" | "administrator" | "super_admin";
  preferred_language: Language;
  district_id?: string | null;
  district_name?: string | null;
  authority_id?: string | null;
  department_id?: string | null;
  department_name?: string | null;
  employee_id?: string | null;
  designation?: string | null;
  profile_photo_url?: string | null;
  account_status: string;
  email_verified: boolean;
  created_at?: string | null;
  last_login_at?: string | null;
}

export interface ApiDistrict {
  id: string;
  district_name: string;
  district_code?: string | null;
  state: string;
  official_source_url?: string | null;
  verification_status: string;
}

export interface ApiDepartment {
  id: string;
  department_name: string;
  department_description?: string | null;
  department_category: string;
  official_website?: string | null;
  verification_status: string;
}

export interface ApiAuthority {
  id: string;
  authority_name: string;
  authority_type: string;
  department_id?: string | null;
  department_name?: string | null;
  district_id?: string | null;
  district_name?: string | null;
  jurisdiction_description?: string | null;
  handled_categories: string[];
  address?: string | null;
  official_phone?: string | null;
  official_mobile?: string | null;
  official_email?: string | null;
  official_website?: string | null;
  official_complaint_portal?: string | null;
  working_hours?: string | null;
  officer_name?: string | null;
  officer_designation?: string | null;
  source_url?: string | null;
  source_note?: string | null;
  source_verification_label?: string | null;
  verification_status: string;
  is_active?: boolean;
  last_verified_at?: string | null;
}

export interface ApiComplaint {
  id: string;
  complaint_number: string;
  citizen_id: string;
  citizen_name?: string | null;
  title: string;
  original_description: string;
  translated_description?: string | null;
  preferred_language: Language;
  category: string;
  subcategory?: string | null;
  severity: string;
  priority: string;
  status: string;
  district_id: string;
  district_name?: string | null;
  locality?: string | null;
  ward_number?: string | null;
  complete_address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  ai_analysis_id?: string | null;
  ai_analysis?: {
    id: string;
    model_name: string;
    detected_category: string;
    detected_subcategory?: string | null;
    generated_description: string;
    severity: string;
    confidence_score: number;
    recommended_department?: string | null;
    safety_concern?: string | null;
    recommended_action?: string | null;
  } | null;
  assigned_authority_id?: string | null;
  assigned_authority_name?: string | null;
  assigned_department_id?: string | null;
  assigned_department_name?: string | null;
  assigned_staff_id?: string | null;
  assigned_staff_name?: string | null;
  assigned_staff_designation?: string | null;
  assignment_status?: string;
  assignment_created_at?: string | null;
  resolution_remarks?: string | null;
  created_at: string;
  updated_at: string;
  submitted_at?: string | null;
  resolved_at?: string | null;
}

export interface ApiNotification {
  id: string;
  user_id: string;
  complaint_id?: string | null;
  title: string;
  message: string;
  notification_type: string;
  is_read: boolean;
  created_at: string;
}

interface CivicEyeContextValue {
  user: ApiUser | null;
  districts: ApiDistrict[];
  departments: ApiDepartment[];
  authorities: ApiAuthority[];
  complaints: ApiComplaint[];
  notifications: ApiNotification[];
  unreadCount: number;
  language: Language;
  t: TranslationDict;
  loading: boolean;
  backendError: string | null;
  toasts: ToastMessage[];
  setLanguage: (lang: Language) => void;
  addToast: (message: string, type?: ToastMessage["type"]) => void;
  dismissToast: (id: string) => void;
  refreshPublicData: () => Promise<void>;
  refreshComplaints: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  loginWithTokens: (user: ApiUser, accessToken: string, refreshToken: string) => Promise<void>;
  logoutUser: () => Promise<void>;
}

const CivicEyeContext = createContext<CivicEyeContextValue | null>(null);

export function CivicEyeProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [districts, setDistricts] = useState<ApiDistrict[]>([]);
  const [departments, setDepartments] = useState<ApiDepartment[]>([]);
  const [authorities, setAuthorities] = useState<ApiAuthority[]>([]);
  const [complaints, setComplaints] = useState<ApiComplaint[]>([]);
  const [notifications, setNotifications] = useState<ApiNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [language, setLanguageState] = useState<Language>("en");
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, type: ToastMessage["type"] = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  const refreshPublicData = useCallback(async () => {
    try {
      setBackendError(null);
      const [distRes, authRes, deptRes] = await Promise.all([
        apiRequest<{ districts: ApiDistrict[] }>("/districts", { auth: false }),
        apiRequest<{ authorities: ApiAuthority[] }>("/authorities?per_page=250", { auth: false }),
        apiRequest<{ departments: ApiDepartment[] }>("/departments", { auth: false }),
      ]);
      setDistricts(distRes.data.districts || []);
      setAuthorities(authRes.data.authorities || []);
      setDepartments(deptRes.data.departments || []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Backend API unreachable.";
      setBackendError(msg);
    }
  }, []);

  const refreshComplaints = useCallback(async () => {
    const { accessToken } = getStoredTokens();
    if (!accessToken) {
      setComplaints([]);
      return;
    }
    try {
      const res = await apiRequest<{ complaints: ApiComplaint[] }>("/complaints?per_page=50");
      setComplaints(res.data.complaints || []);
    } catch {
      setComplaints([]);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    const { accessToken } = getStoredTokens();
    if (!accessToken) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const res = await apiRequest<{
        notifications: ApiNotification[];
        unread_count: number;
      }>("/notifications");
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unread_count || 0);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const rawLang = localStorage.getItem(STORAGE_LANG_KEY) as Language | null;
        if (rawLang === "en" || rawLang === "pa" || rawLang === "hi") {
          setLanguageState(rawLang);
        }
      } catch {
        // ignore
      }
      await refreshPublicData();
      const { accessToken } = getStoredTokens();
      if (accessToken) {
        try {
          const meRes = await apiRequest<{ user: ApiUser }>("/auth/me");
          setUser(meRes.data.user);
          await Promise.all([refreshComplaints(), refreshNotifications()]);
        } catch {
          clearStoredTokens();
          setUser(null);
        }
      }
      setLoading(false);
    }

    init();
  }, [refreshPublicData, refreshComplaints, refreshNotifications]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
    }
    try {
      localStorage.setItem(STORAGE_LANG_KEY, language);
    } catch {
      // ignore
    }
  }, [language]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const t = useMemo(() => getDictionary(language), [language]);

  const loginWithTokens = useCallback(
    async (nextUser: ApiUser, accessToken: string, refreshToken: string) => {
      setStoredTokens(accessToken, refreshToken);
      setUser(nextUser);
      await Promise.all([refreshComplaints(), refreshNotifications()]);
    },
    [refreshComplaints, refreshNotifications]
  );

  const logoutUser = useCallback(async () => {
    const { refreshToken } = getStoredTokens();
    try {
      if (refreshToken) {
        await apiRequest("/auth/logout", {
          method: "POST",
          body: JSON.stringify({ refresh_token: refreshToken }),
        });
      }
    } catch {
      // ignore
    } finally {
      clearStoredTokens();
      setUser(null);
      setComplaints([]);
      setNotifications([]);
      setUnreadCount(0);
    }
  }, []);

  return (
    <CivicEyeContext.Provider
      value={{
        user,
        districts,
        departments,
        authorities,
        complaints,
        notifications,
        unreadCount,
        language,
        t,
        loading,
        backendError,
        toasts,
        setLanguage,
        addToast,
        dismissToast,
        refreshPublicData,
        refreshComplaints,
        refreshNotifications,
        loginWithTokens,
        logoutUser,
      }}
    >
      {children}
    </CivicEyeContext.Provider>
  );
}

export function useCivicEye() {
  const ctx = useContext(CivicEyeContext);
  if (!ctx) {
    throw new Error("useCivicEye must be used within CivicEyeProvider");
  }
  return ctx;
}
