// Larry Billing Extension — Type Definitions

export interface TimeEntry {
  date: string;
  matter: string;
  description: string;
  hours: number;
  rate: number;
  billable: boolean;
  lawyer: string;
}

export type BillableClassification = "billable" | "non_billable" | "flagged";

export interface TrustTransaction {
  date: string;
  matter: string;
  description: string;
  amount: number;
  type: "deposit" | "withdrawal" | "interest";
  reference: string;
}

export interface InvoiceData {
  matter: string;
  client: string;
  entries: TimeEntry[];
  disbursements: { description: string; amount: number }[];
  trust_credit: number;
  subtotal: number;
  hst: number;
  total: number;
  balance_due: number;
}

export interface BillingSummary {
  total_hours: number;
  billable_hours: number;
  non_billable_hours: number;
  billable_ratio: number;
  total_fees: number;
  matters_summary: { matter: string; hours: number; fees: number }[];
}
