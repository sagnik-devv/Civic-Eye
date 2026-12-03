export type Language = "en" | "pa" | "hi";

export type UserRole = "citizen" | "authority";

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  organisation?: string;
  district?: string;
}

export type IssueCategory =
  | "Road Damage"
  | "Garbage Accumulation"
  | "Waterlogging"
  | "Broken Streetlights"
  | "Open Drains"
  | "Public Infrastructure";

export type IssuePriority = "Low" | "Medium" | "High" | "Critical";

export type ComplaintStatus =
  | "Reported"
  | "AI Analysed"
  | "Verified"
  | "Assigned"
  | "In Progress"
  | "Resolved"
  | "Rejected";

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
}

export interface Detection {
  category: IssueCategory;
  confidence: number;
  boundingBox: BoundingBox;
  modelVersion?: string;
  detectedObjects?: string[];
  aiSummary?: Record<Language, string>;
  recommendedAction?: Record<Language, string>;
}

export interface TimelineEvent {
  status: ComplaintStatus;
  timestamp: string;
  note: string;
  actor: string;
}

export interface Complaint {
  id: string;
  title: string;
  category: IssueCategory;
  description: string;
  originalLanguage: Language;
  translations?: Partial<Record<Language, { title: string; description: string }>>;
  image: string;
  resolutionImage?: string;
  latitude: number;
  longitude: number;
  state: "Punjab";
  district: string;
  localBody?: string;
  ward?: string;
  address: string;
  locality: string;
  priority: IssuePriority;
  status: ComplaintStatus;
  confidence: number;
  boundingBox: BoundingBox;
  departmentId: string;
  recommendedAuthorityId?: string;
  userId: string;
  citizenName: string;
  authorityRemarks?: string;
  duplicateCount?: number;
  timeline: TimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface Department {
  id: string;
  name: string;
  head: string;
  email: string;
  slaHours: number;
  assignedComplaints: number;
  pendingComplaints: number;
  resolvedComplaints: number;
  avgResolutionHours: number;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

export type LocalBodyType =
  | "Municipal Corporation"
  | "Municipal Council"
  | "Nagar Panchayat"
  | "District Administration"
  | "Gram Panchayat / Block";

export interface LocalBody {
  id: string;
  name: string;
  type: LocalBodyType;
  district: string;
  wards: string[];
}

export interface District {
  id: string;
  slug: string;
  name: string;
  namePa: string;
  nameHi: string;
  headquarters: string;
  region: "Majha" | "Doaba" | "Malwa";
  latitude: number;
  longitude: number;
  localBodies: LocalBody[];
}

export type AuthorityLevel =
  | "State"
  | "District"
  | "Urban Local Body"
  | "Rural Administration"
  | "Specialised";

export type VerificationStatus = "Verified" | "Partially Verified" | "Unverified";

export interface AuthorityContact {
  phone: string | null;
  additionalHelplines: string[];
  email: string | null;
  website: string | null;
  complaintPortalUrl: string | null;
  officeAddress: string | null;
  workingHours: string | null;
}

export interface VerificationRecord {
  status: VerificationStatus;
  lastVerifiedDate: string | null;
  sourceUrl: string | null;
  sourceName: string;
  notes?: string;
}

export interface Jurisdiction {
  state: "Punjab";
  scope: "Statewide" | "District" | "Municipal" | "Rural Block";
  district: string | null;
  localBody: string | null;
}

export interface Authority {
  id: string;
  name: string;
  department: string;
  level: AuthorityLevel;
  jurisdiction: Jurisdiction;
  officerDesignation: string;
  officerName: string | null;
  escalationAuthority: string | null;
  categories: IssueCategory[];
  contact: AuthorityContact;
  verification: VerificationRecord;
}

export interface Helpline {
  id: string;
  serviceName: string;
  number: string;
  purpose: string;
  availability: string;
  category: "Emergency" | "Utility" | "Civic Grievance";
  source: string;
  verificationDate: string;
}

export interface AuthorityCorrectionFlag {
  id: string;
  complaintId: string;
  authorityId: string;
  reason: string;
  suggestedAuthority: string;
  submittedAt: string;
  status: "Pending Review" | "Resolved";
}
