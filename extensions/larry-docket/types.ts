// Larry Docket Extension — Type Definitions

export interface RcpRule {
  days: number;
  description: string;
  citation: string;
  excludeWeekends: boolean;
}

export interface CourtInfo {
  name: string;
  city: string;
  address: string;
  phone: string;
  filing_hours: string;
  efiling_url: string;
}

export interface DeadlineEntry {
  matter_name: string;
  filename: string;
  next_deadline: string;
  next_deadline_desc: string;
  client?: string;
  opposing?: string;
  status?: string;
}

export interface ServiceMethod {
  days: number;
  description: string;
  citation: string;
}

export interface FilingChecklistItem {
  item: string;
  form_number?: string;
  notes?: string;
}

export interface FilingChecklist {
  motion_type: string;
  display_name: string;
  items: FilingChecklistItem[];
}

export type DeadlineGroup = "OVERDUE" | "THIS_WEEK" | "THIS_MONTH" | "UPCOMING";

export interface GroupedDeadlines {
  OVERDUE: DeadlineEntry[];
  THIS_WEEK: DeadlineEntry[];
  THIS_MONTH: DeadlineEntry[];
  UPCOMING: DeadlineEntry[];
}

export interface DeadlineCalculation {
  rule_number: string;
  rule_description: string;
  citation: string;
  start_date: string;
  days: number;
  exclude_weekends: boolean;
  deadline_date: string;
  adjustments: string[];
}

export interface ServiceDateResult {
  service_method: string;
  service_date: string;
  deemed_service_date: string;
  days_added: number;
  citation: string;
  description: string;
  notes: string;
}
