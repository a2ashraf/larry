// Larry Drafting Extension — Type Definitions

// ─── Small Claims Court Forms ───────────────────────────────────────────────

export type SmallClaimsFormId = "1A" | "7A" | "9A" | "9B" | "10A" | "11B";

export interface SmallClaimsFormInfo {
  id: SmallClaimsFormId;
  name: string;
  description: string;
}

export const SMALL_CLAIMS_FORMS: Record<SmallClaimsFormId, SmallClaimsFormInfo> = {
  "1A": {
    id: "1A",
    name: "Plaintiff's Claim",
    description: "Initiating document for a Small Claims Court action (max $35,000)",
  },
  "7A": {
    id: "7A",
    name: "Defence",
    description: "Defendant's response to a Plaintiff's Claim in Small Claims Court",
  },
  "9A": {
    id: "9A",
    name: "Notice of Motion",
    description: "Notice to other parties of a motion to be heard by the court",
  },
  "9B": {
    id: "9B",
    name: "Affidavit",
    description: "Sworn statement of facts in support of a motion or claim",
  },
  "10A": {
    id: "10A",
    name: "Terms of Settlement",
    description: "Written agreement between parties to resolve the dispute",
  },
  "11B": {
    id: "11B",
    name: "Default Judgment",
    description: "Judgment obtained when defendant fails to file a defence",
  },
};

// ─── Employment Letters ─────────────────────────────────────────────────────

export type EmploymentLetterType =
  | "offer"
  | "termination_with_cause"
  | "termination_without_cause"
  | "severance"
  | "resignation_acceptance";

// ─── Affidavit Data ─────────────────────────────────────────────────────────

export interface AffidavitData {
  deponent_name: string;
  facts: string[];
  exhibits?: string[];
}

// ─── Factum Parts ───────────────────────────────────────────────────────────

export interface FactumParts {
  overview: string;
  facts: string;
  issues: string[];
  law_and_argument: string;
  order_requested: string;
}
