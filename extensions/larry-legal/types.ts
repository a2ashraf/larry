// Larry Legal Extension — Type Definitions

export interface LarryLegalConfig {
  canliiApiKey?: string;
  defaultJurisdiction?: string;
}

// assess_limitation types
export type AlertLevel = "EXPIRED" | "URGENT_WARNING" | "CAUTION" | "OK";

export interface LimitationResult {
  claim_type: string;
  incident_date: string;
  limitation_date: string;
  days_remaining: number;
  alert_level: AlertLevel;
  message: string;
  authority: string;
}

// search_canlii types
export type Jurisdiction = "ON" | "BC" | "AB" | "federal";
export type SearchType = "case" | "legislation";

export interface CanliiResult {
  title: string;
  citation: string;
  date: string;
  url: string;
  snippet?: string;
}

// analyze_case types
export interface CaseAnalysis {
  title: string;
  citation: string;
  court: string;
  judge: string;
  date: string;
  parties: { plaintiff: string; defendant: string };
  counsel: { for_plaintiff: string; for_defendant: string };
  verdict: string;
  damages?: string;
  ratio: string[];
  cited_cases: string[];
  url: string;
}

// create_matter types
export interface MatterData {
  client: string;
  opposing: string;
  claim_type: string;
  incident_date: string;
  court?: string;
  court_file_no?: string;
}

export interface MatterFile {
  filename: string;
  path: string;
  limitation_date: string;
  alert_level: AlertLevel;
}

// draft_correspondence types
export type CorrespondenceTone = "aggressive" | "firm" | "conciliatory" | "neutral";

// fill_court_form types
export type OntarioFormId = "4A" | "7A" | "14A" | "14F" | "18A" | "18B";

export interface FormInfo {
  id: OntarioFormId;
  name: string;
  court: string;
  description: string;
}

export const ONTARIO_FORMS: Record<OntarioFormId, FormInfo> = {
  "4A": { id: "4A", name: "General Heading", court: "Superior Court", description: "Standard heading for all Superior Court documents" },
  "7A": { id: "7A", name: "Request to Clerk", court: "Superior Court", description: "Request for default judgment or other clerk actions" },
  "14A": { id: "14A", name: "Statement of Claim (General)", court: "Superior Court", description: "Initiating document for a civil action" },
  "14F": { id: "14F", name: "Information for Court Use", court: "Superior Court", description: "Filed with Statement of Claim — classifies the proceeding" },
  "18A": { id: "18A", name: "Statement of Defence", court: "Superior Court", description: "Defendant's response to a Statement of Claim" },
  "18B": { id: "18B", name: "Notice of Intent to Defend", court: "Superior Court", description: "Preserves defendant's right to file a defence" },
};
