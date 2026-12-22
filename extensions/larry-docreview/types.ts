// Larry Document Review Extension — Type Definitions

export type ClauseType =
  | "termination"
  | "indemnification"
  | "limitation_of_liability"
  | "non_compete"
  | "non_solicitation"
  | "confidentiality"
  | "ip_assignment"
  | "governing_law"
  | "dispute_resolution"
  | "force_majeure"
  | "assignment"
  | "severability"
  | "entire_agreement"
  | "notice"
  | "payment_terms"
  | "warranty"
  | "insurance"
  | "rent_review"
  | "break_clause";

export type RiskLevel = "high" | "medium" | "low";

export interface ClauseDefinition {
  type: ClauseType;
  keywords: string[];
  risk_indicators: string[];
  standard_benchmark: string;
}

export interface IdentifiedClause {
  type: ClauseType;
  text: string;
  risk_level: RiskLevel;
  recommendation: string;
}

export interface DiffResult {
  additions: string[];
  deletions: string[];
  modifications: { old: string; new: string }[];
  summary: string;
}

export type PrivilegeType =
  | "solicitor_client"
  | "litigation"
  | "settlement"
  | "common_interest";

export interface PrivilegeLogEntry {
  doc_id: string;
  date: string;
  author: string;
  recipients: string[];
  description: string;
  privilege_type: PrivilegeType;
  basis: string;
}

export interface BatesScheme {
  prefix: string;
  start_number: number;
  doc_assignments: { doc_name: string; range_start: string; range_end: string }[];
}

export type ContractType =
  | "employment"
  | "commercial"
  | "lease"
  | "nda"
  | "services"
  | "purchase";
