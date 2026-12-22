// Larry Research Extension — Type Definitions

export type Jurisdiction =
  | "ON"
  | "BC"
  | "AB"
  | "SK"
  | "MB"
  | "QC"
  | "NB"
  | "NS"
  | "PE"
  | "NL"
  | "federal";

export interface LegislationPortal {
  name: string;
  baseUrl: string;
  searchUrl: string;
}

export const LEGISLATION_PORTALS: Record<Jurisdiction, LegislationPortal> = {
  ON: {
    name: "Ontario e-Laws",
    baseUrl: "https://www.ontario.ca/laws",
    searchUrl: "https://www.ontario.ca/laws/search",
  },
  BC: {
    name: "BC Laws",
    baseUrl: "https://www.bclaws.gov.bc.ca",
    searchUrl: "https://www.bclaws.gov.bc.ca/search",
  },
  AB: {
    name: "Alberta King's Printer",
    baseUrl: "https://kings-printer.alberta.ca",
    searchUrl: "https://kings-printer.alberta.ca/legislation",
  },
  SK: {
    name: "Saskatchewan Publications Centre",
    baseUrl: "https://publications.saskatchewan.ca",
    searchUrl: "https://publications.saskatchewan.ca/#/categories/702",
  },
  MB: {
    name: "Manitoba Laws",
    baseUrl: "https://web2.gov.mb.ca/laws",
    searchUrl: "https://web2.gov.mb.ca/laws/statutes/index_alpha.php",
  },
  QC: {
    name: "LegisQuebec",
    baseUrl: "https://www.legisquebec.gouv.qc.ca",
    searchUrl: "https://www.legisquebec.gouv.qc.ca/en/search",
  },
  NB: {
    name: "New Brunswick Laws",
    baseUrl: "https://laws.gnb.ca",
    searchUrl: "https://laws.gnb.ca/Search",
  },
  NS: {
    name: "Nova Scotia Legislature",
    baseUrl: "https://www.nslegislature.ca",
    searchUrl: "https://www.nslegislature.ca/legc/index.htm",
  },
  PE: {
    name: "PEI Laws Online",
    baseUrl: "https://www.princeedwardisland.ca/en/legislation/all",
    searchUrl: "https://www.princeedwardisland.ca/en/legislation/all",
  },
  NL: {
    name: "Newfoundland & Labrador Laws",
    baseUrl: "https://www.assembly.nl.ca/Legislation/sr/statutes",
    searchUrl: "https://www.assembly.nl.ca/Legislation/sr/statutes",
  },
  federal: {
    name: "Justice Laws (Federal)",
    baseUrl: "https://laws-lois.justice.gc.ca",
    searchUrl: "https://laws-lois.justice.gc.ca/Search/Search.aspx",
  },
};

// IRAC memo section
export interface MemoSection {
  heading: string;
  content: string;
}

// Headnote extraction result
export interface HeadnoteResult {
  style_of_cause: string;
  court: string;
  date: string;
  judge: string;
  ratio_decidendi: string[];
  holdings: string[];
  headnotes: string[];
  distinguishing_features: string[];
  statutory_provisions: string[];
}
