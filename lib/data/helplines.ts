import { Helpline } from "../types";

/**
 * Official Emergency & Public Service Helplines applicable in Punjab, India.
 * Only widely established, verified statutory numbers are listed.
 */
export const PUNJAB_HELPLINES: Helpline[] = [
  {
    id: "hl-112",
    serviceName: "Emergency Response Support System (ERSS)",
    number: "112",
    purpose: "Unified emergency response for police, fire, medical, and disaster emergencies.",
    availability: "24/7",
    category: "Emergency",
    source: "Ministry of Home Affairs / Punjab Police ERSS",
    verificationDate: "2026-11-20",
  },
  {
    id: "hl-100",
    serviceName: "Punjab Police Control Room",
    number: "100",
    purpose: "Immediate law & order, traffic hazards, and public safety emergencies.",
    availability: "24/7",
    category: "Emergency",
    source: "Punjab Police Official Directory",
    verificationDate: "2026-11-20",
  },
  {
    id: "hl-101",
    serviceName: "Fire & Rescue Services",
    number: "101",
    purpose: "Fire outbreaks, electrical transformer fires, and structural rescue.",
    availability: "24/7",
    category: "Emergency",
    source: "Punjab Fire Services / National Emergency Number",
    verificationDate: "2026-11-20",
  },
  {
    id: "hl-108",
    serviceName: "Medical & Ambulance Emergency",
    number: "108",
    purpose: "Emergency ambulance dispatch and road accident medical assistance.",
    availability: "24/7",
    category: "Emergency",
    source: "Department of Health & Family Welfare, Punjab",
    verificationDate: "2026-11-20",
  },
  {
    id: "hl-1912",
    serviceName: "PSPCL Electricity Fault Helpline",
    number: "1912",
    purpose: "Power outages, fallen overhead wires, and distribution transformer faults across Punjab.",
    availability: "24/7",
    category: "Utility",
    source: "Punjab State Power Corporation Limited (pspcl.in)",
    verificationDate: "2026-11-20",
  },
];
