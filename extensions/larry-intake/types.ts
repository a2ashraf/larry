// Larry Intake Extension — Type Definitions

export interface IntakeData {
  client_name: string;
  client_email: string;
  client_phone: string;
  matter_type: string;
  opposing_party: string;
  incident_date: string;
  incident_description: string;
  injuries?: string;
  urgency_notes?: string;
}

export interface ConflictMatch {
  matter_file: string;
  party_name: string;
  role: "client" | "opposing" | "witness";
  similarity_score: number;
}

export type UrgencyLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export interface UrgencyScore {
  score: number;
  level: UrgencyLevel;
  factors: string[];
  recommendation: string;
}

export type RetainerType = "hourly" | "contingency" | "flat" | "block";

export interface ReferralEntry {
  name: string;
  firm: string;
  practice_areas: string[];
  location: string;
  phone: string;
  email: string;
  notes: string;
}
