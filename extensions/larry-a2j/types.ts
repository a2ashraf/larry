// Larry A2J Extension — Type Definitions

export type ReadingLevel = "grade_6" | "grade_8" | "grade_10";

export type CourtType = "small_claims" | "superior_court" | "landlord_tenant" | "family";

export type ProceedingStage = "filing" | "service" | "hearing" | "enforcement";

export interface LegalClinic {
  name: string;
  city: string;
  region: string;
  address: string;
  phone: string;
  website: string;
  specialties: string[];
  intake_process: string;
  hours: string;
}

export interface LAOThreshold {
  household_size: number;
  gross_annual_income: number;
}

export interface LegalTerm {
  term_en: string;
  term_fr: string;
  definition_en: string;
  definition_fr: string;
  usage_example: string;
}
