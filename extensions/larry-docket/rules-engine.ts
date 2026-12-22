// Larry Docket Extension — Rules Engine
// Ontario Rules of Civil Procedure date calculations, court directory, and filing checklists

import type {
  RcpRule,
  CourtInfo,
  ServiceMethod,
  FilingChecklist,
  FilingChecklistItem,
  DeadlineCalculation,
} from "./types.js";

// ---- Ontario Statutory Holidays ------------------------------------------------

/**
 * Calculate Easter Sunday using the Anonymous Gregorian algorithm.
 * Returns the date of Easter for the given year.
 */
function calculateEaster(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/**
 * Get the Nth occurrence of a given weekday in a month.
 * weekday: 0 = Sunday, 1 = Monday, etc.
 */
function nthWeekdayOfMonth(year: number, month: number, weekday: number, n: number): Date {
  const first = new Date(year, month, 1);
  const firstWeekday = first.getDay();
  let dayOfMonth = 1 + ((weekday - firstWeekday + 7) % 7) + (n - 1) * 7;
  return new Date(year, month, dayOfMonth);
}

/**
 * Get the Monday on or before a given date (last Monday before or on the date).
 */
function mondayOnOrBefore(year: number, month: number, day: number): Date {
  const target = new Date(year, month, day);
  const dow = target.getDay();
  // If it's Monday (1), return as-is. Otherwise go back to the previous Monday.
  const diff = dow === 0 ? 6 : dow - 1;
  const result = new Date(target);
  result.setDate(result.getDate() - diff);
  return result;
}

/**
 * Returns all Ontario statutory holidays for a given year.
 * These are the days excluded from deadline calculations under the RCP.
 */
export function getOntarioHolidays(year: number): Date[] {
  const holidays: Date[] = [];

  // New Year's Day — January 1
  holidays.push(new Date(year, 0, 1));

  // Family Day — 3rd Monday of February
  holidays.push(nthWeekdayOfMonth(year, 1, 1, 3));

  // Good Friday — 2 days before Easter Sunday
  const easter = calculateEaster(year);
  const goodFriday = new Date(easter);
  goodFriday.setDate(goodFriday.getDate() - 2);
  holidays.push(goodFriday);

  // Victoria Day — Monday before May 25
  holidays.push(mondayOnOrBefore(year, 4, 24));

  // Canada Day — July 1
  holidays.push(new Date(year, 6, 1));

  // Civic Holiday — 1st Monday of August
  holidays.push(nthWeekdayOfMonth(year, 7, 1, 1));

  // Labour Day — 1st Monday of September
  holidays.push(nthWeekdayOfMonth(year, 8, 1, 1));

  // Thanksgiving — 2nd Monday of October
  holidays.push(nthWeekdayOfMonth(year, 9, 1, 2));

  // Remembrance Day — November 11
  holidays.push(new Date(year, 10, 11));

  // Christmas Day — December 25
  holidays.push(new Date(year, 11, 25));

  // Boxing Day — December 26
  holidays.push(new Date(year, 11, 26));

  return holidays;
}

/**
 * Check if a given date is an Ontario statutory holiday.
 */
function isHoliday(date: Date): boolean {
  const year = date.getFullYear();
  const holidays = getOntarioHolidays(year);
  const dateStr = formatDate(date);
  return holidays.some((h) => formatDate(h) === dateStr);
}

/**
 * Check if a date falls on a weekend (Saturday or Sunday).
 */
function isWeekend(date: Date): boolean {
  const dow = date.getDay();
  return dow === 0 || dow === 6;
}

/**
 * Check if a date is a non-business day (weekend or holiday).
 */
function isNonBusinessDay(date: Date): boolean {
  return isWeekend(date) || isHoliday(date);
}

/**
 * Format a Date as YYYY-MM-DD.
 */
export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Advance a date to the next business day if it falls on a weekend or holiday.
 */
function nextBusinessDay(date: Date): Date {
  const result = new Date(date);
  while (isNonBusinessDay(result)) {
    result.setDate(result.getDate() + 1);
  }
  return result;
}

// ---- RCP Rules Database --------------------------------------------------------

export const RCP_RULES: Record<string, RcpRule> = {
  "R.16.01": {
    days: 20,
    description: "Service of originating process",
    citation: "Rules of Civil Procedure, R. 16.01",
    excludeWeekends: false,
  },
  "R.18.01": {
    days: 20,
    description: "File defence after service of claim",
    citation: "Rules of Civil Procedure, R. 18.01",
    excludeWeekends: false,
  },
  "R.18.02": {
    days: 10,
    description: "File Notice of Intent to Defend",
    citation: "Rules of Civil Procedure, R. 18.02",
    excludeWeekends: false,
  },
  "R.19.01(1)": {
    days: 20,
    description: "File reply to defence",
    citation: "Rules of Civil Procedure, R. 19.01(1)",
    excludeWeekends: false,
  },
  "R.20.01(3)": {
    days: 0,
    description: "Summary judgment motion — after pleadings closed",
    citation: "Rules of Civil Procedure, R. 20.01(3)",
    excludeWeekends: false,
  },
  "R.29.04": {
    days: 10,
    description: "Produce documents after discovery notice",
    citation: "Rules of Civil Procedure, R. 29.04",
    excludeWeekends: false,
  },
  "R.30.03(1)": {
    days: 30,
    description: "Answers to undertakings",
    citation: "Rules of Civil Procedure, R. 30.03(1)",
    excludeWeekends: false,
  },
  "R.33.01": {
    days: 0,
    description: "Medical examination — as ordered by the court",
    citation: "Rules of Civil Procedure, R. 33.01",
    excludeWeekends: false,
  },
  "R.34.06": {
    days: 30,
    description: "Written questions deadline",
    citation: "Rules of Civil Procedure, R. 34.06",
    excludeWeekends: false,
  },
  "R.35.04": {
    days: 10,
    description: "Produce documents at examination",
    citation: "Rules of Civil Procedure, R. 35.04",
    excludeWeekends: false,
  },
  "R.37.07": {
    days: 3,
    description: "Serve motion record before hearing",
    citation: "Rules of Civil Procedure, R. 37.07",
    excludeWeekends: true,
  },
  "R.37.10(2)": {
    days: 7,
    description: "File confirmation of motion",
    citation: "Rules of Civil Procedure, R. 37.10(2)",
    excludeWeekends: true,
  },
  "R.39.01(a)": {
    days: 2,
    description: "Serve affidavit for motion",
    citation: "Rules of Civil Procedure, R. 39.01(a)",
    excludeWeekends: true,
  },
  "R.48.14": {
    days: 1825,
    description: "Dismissal for delay (5 years from commencement)",
    citation: "Rules of Civil Procedure, R. 48.14",
    excludeWeekends: false,
  },
  "R.50.02": {
    days: 0,
    description: "Pre-trial conference — as ordered by the court",
    citation: "Rules of Civil Procedure, R. 50.02",
    excludeWeekends: false,
  },
  "R.51.05": {
    days: 30,
    description: "Setting action down for trial",
    citation: "Rules of Civil Procedure, R. 51.05",
    excludeWeekends: false,
  },
  "R.52.01": {
    days: 0,
    description: "Trial scheduling — as scheduled by the court",
    citation: "Rules of Civil Procedure, R. 52.01",
    excludeWeekends: false,
  },
  "R.56.01": {
    days: 15,
    description: "Costs assessment timeline",
    citation: "Rules of Civil Procedure, R. 56.01",
    excludeWeekends: false,
  },
  "R.57.07": {
    days: 30,
    description: "Costs order timeline",
    citation: "Rules of Civil Procedure, R. 57.07",
    excludeWeekends: false,
  },
  "R.59.06": {
    days: 30,
    description: "Set aside default judgment",
    citation: "Rules of Civil Procedure, R. 59.06",
    excludeWeekends: false,
  },
  "R.61.04": {
    days: 30,
    description: "File notice of appeal",
    citation: "Rules of Civil Procedure, R. 61.04",
    excludeWeekends: false,
  },
  "R.61.09": {
    days: 30,
    description: "Perfect appeal",
    citation: "Rules of Civil Procedure, R. 61.09",
    excludeWeekends: false,
  },
  "R.61.12": {
    days: 10,
    description: "Cross-appeal",
    citation: "Rules of Civil Procedure, R. 61.12",
    excludeWeekends: false,
  },
  "R.62.01": {
    days: 30,
    description: "Motion for new trial",
    citation: "Rules of Civil Procedure, R. 62.01",
    excludeWeekends: false,
  },
  "R.76.04": {
    days: 10,
    description: "Simplified procedure — File jury notice",
    citation: "Rules of Civil Procedure, R. 76.04",
    excludeWeekends: false,
  },
};

// ---- Deadline Calculation (Rule 3.01 Logic) ------------------------------------

/**
 * Calculate a deadline date from a start date and number of days, applying
 * Ontario RCP Rule 3.01 logic:
 *
 * - If the period is 7 days or less AND excludeWeekends is true:
 *   exclude Saturdays, Sundays, and statutory holidays when counting days
 * - If the period is more than 7 days:
 *   count calendar days, but if the deadline falls on a weekend or holiday,
 *   move it forward to the next business day
 *
 * Returns the calculated deadline as a YYYY-MM-DD string plus adjustment notes.
 */
export function calculateDeadline(
  startDate: string,
  days: number,
  excludeWeekends: boolean
): { deadline: string; adjustments: string[] } {
  const adjustments: string[] = [];
  const start = new Date(startDate + "T00:00:00");

  if (days === 0) {
    return {
      deadline: startDate,
      adjustments: ["This rule has no fixed day count — deadline is as ordered/scheduled by the court."],
    };
  }

  if (days <= 7 && excludeWeekends) {
    // Short period: count only business days
    adjustments.push(`Period is ${days} days or less with weekend/holiday exclusion (R. 3.01)`);
    let businessDaysCount = 0;
    const current = new Date(start);

    while (businessDaysCount < days) {
      current.setDate(current.getDate() + 1);
      if (!isNonBusinessDay(current)) {
        businessDaysCount++;
      } else {
        const reason = isWeekend(current) ? "weekend" : "statutory holiday";
        adjustments.push(`Skipped ${formatDate(current)} (${reason})`);
      }
    }

    return {
      deadline: formatDate(current),
      adjustments,
    };
  } else {
    // Long period (or short period without weekend exclusion): count calendar days
    const rawDeadline = new Date(start);
    rawDeadline.setDate(rawDeadline.getDate() + days);
    adjustments.push(`Counted ${days} calendar days from ${startDate}`);

    const rawDateStr = formatDate(rawDeadline);

    if (isNonBusinessDay(rawDeadline)) {
      const reason = isWeekend(rawDeadline) ? "weekend" : "statutory holiday";
      adjustments.push(`Raw deadline ${rawDateStr} falls on a ${reason}`);
      const adjusted = nextBusinessDay(rawDeadline);
      adjustments.push(`Moved to next business day: ${formatDate(adjusted)} (R. 3.01)`);
      return {
        deadline: formatDate(adjusted),
        adjustments,
      };
    }

    return {
      deadline: rawDateStr,
      adjustments,
    };
  }
}

// ---- Court Directory -----------------------------------------------------------

export const COURT_DIRECTORY: Record<string, CourtInfo> = {
  "superior-toronto": {
    name: "Ontario Superior Court of Justice - Toronto",
    city: "Toronto",
    address: "361 University Avenue, Toronto, ON M5G 1T3",
    phone: "(416) 327-5100",
    filing_hours: "Monday-Friday, 8:30 AM - 5:00 PM",
    efiling_url: "https://www.ontariocourtforms.on.ca/",
  },
  "superior-ottawa": {
    name: "Ontario Superior Court of Justice - Ottawa",
    city: "Ottawa",
    address: "161 Elgin Street, Ottawa, ON K2P 2K1",
    phone: "(613) 239-1385",
    filing_hours: "Monday-Friday, 8:30 AM - 5:00 PM",
    efiling_url: "https://www.ontariocourtforms.on.ca/",
  },
  "superior-hamilton": {
    name: "Ontario Superior Court of Justice - Hamilton",
    city: "Hamilton",
    address: "45 Main Street East, Hamilton, ON L8N 2B7",
    phone: "(905) 645-5252",
    filing_hours: "Monday-Friday, 8:30 AM - 5:00 PM",
    efiling_url: "https://www.ontariocourtforms.on.ca/",
  },
  "superior-london": {
    name: "Ontario Superior Court of Justice - London",
    city: "London",
    address: "80 Dundas Street, London, ON N6A 6A3",
    phone: "(519) 660-3090",
    filing_hours: "Monday-Friday, 8:30 AM - 5:00 PM",
    efiling_url: "https://www.ontariocourtforms.on.ca/",
  },
  "superior-brampton": {
    name: "Ontario Superior Court of Justice - Brampton",
    city: "Brampton",
    address: "7755 Hurontario Street, Brampton, ON L6W 4T1",
    phone: "(905) 456-4700",
    filing_hours: "Monday-Friday, 8:30 AM - 5:00 PM",
    efiling_url: "https://www.ontariocourtforms.on.ca/",
  },
  "superior-newmarket": {
    name: "Ontario Superior Court of Justice - Newmarket",
    city: "Newmarket",
    address: "50 Eagle Street West, Newmarket, ON L3Y 6B1",
    phone: "(905) 853-4809",
    filing_hours: "Monday-Friday, 8:30 AM - 5:00 PM",
    efiling_url: "https://www.ontariocourtforms.on.ca/",
  },
  "small-claims-toronto": {
    name: "Small Claims Court - Toronto",
    city: "Toronto",
    address: "47 Sheppard Avenue East, Toronto, ON M2N 5X5",
    phone: "(416) 326-3554",
    filing_hours: "Monday-Friday, 8:30 AM - 5:00 PM",
    efiling_url: "https://www.ontariocourtforms.on.ca/",
  },
  "court-of-appeal": {
    name: "Ontario Court of Appeal",
    city: "Toronto",
    address: "130 Queen Street West, Toronto, ON M5H 2N5",
    phone: "(416) 327-5020",
    filing_hours: "Monday-Friday, 8:30 AM - 5:00 PM",
    efiling_url: "https://www.ontariocourtforms.on.ca/",
  },
  "divisional-court": {
    name: "Divisional Court",
    city: "Toronto",
    address: "130 Queen Street West, Toronto, ON M5H 2N5",
    phone: "(416) 327-5100",
    filing_hours: "Monday-Friday, 8:30 AM - 5:00 PM",
    efiling_url: "https://www.ontariocourtforms.on.ca/",
  },
};

// ---- Filing Checklists ---------------------------------------------------------

export const FILING_CHECKLISTS: Record<string, FilingChecklist> = {
  summary_judgment: {
    motion_type: "summary_judgment",
    display_name: "Summary Judgment Motion (R. 20)",
    items: [
      { item: "Notice of Motion", form_number: "37A", notes: "Must set out precise relief sought and grounds" },
      { item: "Affidavit(s)", notes: "Sworn evidence supporting the motion — must be based on personal knowledge or identified source" },
      { item: "Factum", notes: "Maximum 25 pages — concise statement of facts, issues, law, and argument" },
      { item: "Book of Authorities", notes: "Tabbed collection of all case law and statutory provisions cited in factum" },
      { item: "Draft Order", notes: "Proposed form of order for the judge to sign if motion granted" },
      { item: "Confirmation Form", notes: "Must be filed 2 days before hearing per R. 37.10(2)" },
    ],
  },
  default_judgment: {
    motion_type: "default_judgment",
    display_name: "Default Judgment (R. 19)",
    items: [
      { item: "Requisition", form_number: "19D", notes: "Request for default judgment — includes calculation of amounts" },
      { item: "Affidavit of Service", notes: "Proof that the Statement of Claim was properly served on the defendant" },
      { item: "Affidavit of Default", form_number: "19A", notes: "Sworn statement that no defence has been filed" },
      { item: "Bill of Costs", notes: "Itemized costs to be included in the judgment" },
      { item: "Draft Judgment", notes: "Proposed judgment for the registrar to sign" },
    ],
  },
  motion_to_strike: {
    motion_type: "motion_to_strike",
    display_name: "Motion to Strike Pleadings (R. 21/25)",
    items: [
      { item: "Notice of Motion", form_number: "37A", notes: "Identify specific paragraphs to be struck and the rule relied upon" },
      { item: "Affidavit", notes: "Supporting evidence — may not be needed if motion is purely on the pleadings" },
      { item: "Factum", notes: "Legal argument for striking — cite R. 21.01 or R. 25.11 as applicable" },
      { item: "Book of Authorities", notes: "Cases supporting the strike motion" },
      { item: "Draft Order", notes: "Specify which paragraphs are struck and any consequential relief" },
      { item: "Confirmation Form", notes: "Must be filed 2 days before hearing per R. 37.10(2)" },
    ],
  },
  motion_to_compel: {
    motion_type: "motion_to_compel",
    display_name: "Motion to Compel (R. 30/34/35)",
    items: [
      { item: "Notice of Motion", form_number: "37A", notes: "Detail what is being sought and the refusal/failure to comply" },
      { item: "Affidavit of non-compliance", notes: "Describe the discovery process, what was requested, and the refusal or inadequate response" },
      { item: "Factum", notes: "Legal argument for production — relevance and proportionality" },
      { item: "Correspondence re: undertakings", notes: "Exhibit the letters/emails requesting compliance before bringing the motion" },
      { item: "Draft Order", notes: "Timeline for compliance, cost consequences of non-compliance" },
    ],
  },
  motion_for_summary_trial: {
    motion_type: "motion_for_summary_trial",
    display_name: "Motion for Summary Trial (R. 20.04)",
    items: [
      { item: "Notice of Motion", notes: "Request for summary trial under enhanced powers of R. 20.04" },
      { item: "Affidavits of witnesses", notes: "All witness evidence in affidavit form — cross-examination may be ordered" },
      { item: "Expert reports", notes: "Any expert opinion evidence served in compliance with R. 53.03" },
      { item: "Factum", notes: "Maximum 30 pages — comprehensive argument on merits" },
      { item: "Book of Authorities", notes: "All case law and statutory provisions cited" },
      { item: "Draft Order", notes: "Proposed judgment on the merits including damages/declaratory relief" },
    ],
  },
};

// ---- Service Methods (R. 16.06) ------------------------------------------------

export const SERVICE_METHODS: Record<string, ServiceMethod> = {
  personal: {
    days: 0,
    description: "Deemed served same day",
    citation: "Rules of Civil Procedure, R. 16.06",
  },
  email: {
    days: 1,
    description: "Deemed served next business day if sent after 4pm",
    citation: "Rules of Civil Procedure, R. 16.06",
  },
  fax: {
    days: 1,
    description: "Deemed served next business day if sent after 4pm",
    citation: "Rules of Civil Procedure, R. 16.06",
  },
  mail: {
    days: 5,
    description: "Deemed served 5 days after mailing",
    citation: "Rules of Civil Procedure, R. 16.06",
  },
  courier: {
    days: 2,
    description: "Deemed served 2 days after pickup",
    citation: "Rules of Civil Procedure, R. 16.06",
  },
  document_exchange: {
    days: 1,
    description: "Deemed served next business day",
    citation: "Rules of Civil Procedure, R. 16.06",
  },
};
