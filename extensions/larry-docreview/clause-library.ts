// Larry Document Review Extension — Clause Library & Playbook Standards

import type { ClauseDefinition, ContractType } from "./types.js";

/**
 * Comprehensive clause definitions organized by contract type.
 * Each clause includes keywords for detection, risk indicators,
 * and a standard benchmark for Ontario law practice.
 */
export const CLAUSE_LIBRARY: Record<ContractType, ClauseDefinition[]> = {
  employment: [
    {
      type: "termination",
      keywords: ["termination", "dismissal", "end of employment", "notice period"],
      risk_indicators: ["without cause", "immediate", "no notice"],
      standard_benchmark: "Reasonable notice or ESA minimum",
    },
    {
      type: "non_compete",
      keywords: ["non-compete", "competition", "restrictive covenant", "competing business"],
      risk_indicators: ["worldwide", "perpetual", "unreasonable scope", "> 2 years"],
      standard_benchmark:
        "Reasonable in scope, geography, and duration (typically 6-12 months)",
    },
    {
      type: "non_solicitation",
      keywords: ["non-solicitation", "solicit clients", "solicit employees"],
      risk_indicators: ["> 2 years", "all clients", "broad scope"],
      standard_benchmark: "12-24 months, limited to direct contacts",
    },
    {
      type: "confidentiality",
      keywords: ["confidential", "proprietary", "trade secret", "non-disclosure"],
      risk_indicators: ["perpetual", "overly broad definition"],
      standard_benchmark: "Reasonable definition with carve-outs for public info",
    },
    {
      type: "ip_assignment",
      keywords: [
        "intellectual property",
        "invention",
        "work product",
        "assignment of rights",
      ],
      risk_indicators: ["all inventions", "pre-existing IP", "no compensation"],
      standard_benchmark:
        "Limited to work-related IP created during employment",
    },
  ],

  commercial: [
    {
      type: "indemnification",
      keywords: ["indemnify", "hold harmless", "indemnification"],
      risk_indicators: ["uncapped", "consequential damages", "one-sided"],
      standard_benchmark: "Mutual, capped at contract value",
    },
    {
      type: "limitation_of_liability",
      keywords: [
        "limitation of liability",
        "liability cap",
        "maximum liability",
        "aggregate liability",
      ],
      risk_indicators: ["no cap", "< contract value", "excludes gross negligence"],
      standard_benchmark:
        "Capped at 12 months of fees or contract value",
    },
    {
      type: "governing_law",
      keywords: ["governing law", "jurisdiction", "applicable law"],
      risk_indicators: ["foreign jurisdiction", "arbitration required"],
      standard_benchmark: "Ontario law, Ontario courts",
    },
    {
      type: "force_majeure",
      keywords: ["force majeure", "act of god", "beyond control"],
      risk_indicators: ["no pandemic", "narrow definition", "no termination right"],
      standard_benchmark:
        "Broad definition including pandemic, with termination if > 6 months",
    },
    {
      type: "payment_terms",
      keywords: ["payment", "invoice", "net 30", "net 60"],
      risk_indicators: ["net 90+", "no late interest", "condition precedent"],
      standard_benchmark: "Net 30, 1.5% monthly late interest",
    },
    {
      type: "warranty",
      keywords: ["warranty", "represents and warrants", "guarantee"],
      risk_indicators: ["as-is", "no warranty", "disclaimer"],
      standard_benchmark:
        "Reasonable warranties for fitness and merchantability",
    },
  ],

  lease: [
    {
      type: "rent_review",
      keywords: ["rent review", "rent increase", "CPI", "market rent"],
      risk_indicators: ["uncapped increase", "annual > CPI+3%"],
      standard_benchmark: "Annual CPI adjustment with cap",
    },
    {
      type: "break_clause",
      keywords: ["break clause", "early termination", "lease termination"],
      risk_indicators: ["no break clause", "penalty > 6 months"],
      standard_benchmark: "Mutual break with 6 months notice after year 3",
    },
    {
      type: "assignment",
      keywords: ["assignment", "subletting", "transfer"],
      risk_indicators: ["no assignment", "landlord absolute discretion"],
      standard_benchmark:
        "Assignment with landlord consent, not unreasonably withheld",
    },
    {
      type: "insurance",
      keywords: ["insurance", "coverage", "liability insurance"],
      risk_indicators: ["$5M+", "all-risk", "tenant bears all"],
      standard_benchmark: "Reasonable coverage for tenant's use",
    },
  ],

  nda: [
    {
      type: "confidentiality",
      keywords: ["confidential information", "proprietary", "disclosed"],
      risk_indicators: ["perpetual", "all information", "no exceptions"],
      standard_benchmark:
        "2-5 year term with standard exceptions (public, independent, compelled)",
    },
    {
      type: "entire_agreement",
      keywords: ["entire agreement", "supersedes", "prior agreements"],
      risk_indicators: ["no amendment provision"],
      standard_benchmark: "Standard with written amendment requirement",
    },
  ],

  services: [
    {
      type: "indemnification",
      keywords: ["indemnify", "hold harmless", "indemnification"],
      risk_indicators: ["uncapped", "consequential damages", "one-sided"],
      standard_benchmark: "Mutual, capped at contract value",
    },
    {
      type: "limitation_of_liability",
      keywords: [
        "limitation of liability",
        "liability cap",
        "maximum liability",
        "aggregate liability",
      ],
      risk_indicators: ["no cap", "< contract value", "excludes gross negligence"],
      standard_benchmark:
        "Capped at 12 months of fees or contract value",
    },
    {
      type: "governing_law",
      keywords: ["governing law", "jurisdiction", "applicable law"],
      risk_indicators: ["foreign jurisdiction", "arbitration required"],
      standard_benchmark: "Ontario law, Ontario courts",
    },
    {
      type: "payment_terms",
      keywords: ["payment", "invoice", "net 30", "net 60"],
      risk_indicators: ["net 90+", "no late interest", "condition precedent"],
      standard_benchmark: "Net 30, 1.5% monthly late interest",
    },
    {
      type: "warranty",
      keywords: ["warranty", "represents and warrants", "guarantee"],
      risk_indicators: ["as-is", "no warranty", "disclaimer"],
      standard_benchmark:
        "Reasonable warranties for fitness and merchantability",
    },
    {
      type: "confidentiality",
      keywords: ["confidential", "proprietary", "trade secret", "non-disclosure"],
      risk_indicators: ["perpetual", "overly broad definition"],
      standard_benchmark: "Reasonable definition with carve-outs for public info",
    },
  ],

  purchase: [
    {
      type: "indemnification",
      keywords: ["indemnify", "hold harmless", "indemnification"],
      risk_indicators: ["uncapped", "consequential damages", "one-sided"],
      standard_benchmark: "Mutual, capped at purchase price",
    },
    {
      type: "limitation_of_liability",
      keywords: [
        "limitation of liability",
        "liability cap",
        "maximum liability",
        "aggregate liability",
      ],
      risk_indicators: ["no cap", "< contract value", "excludes gross negligence"],
      standard_benchmark: "Capped at purchase price",
    },
    {
      type: "warranty",
      keywords: ["warranty", "represents and warrants", "guarantee"],
      risk_indicators: ["as-is", "no warranty", "disclaimer"],
      standard_benchmark:
        "Reasonable warranties for fitness and merchantability",
    },
    {
      type: "governing_law",
      keywords: ["governing law", "jurisdiction", "applicable law"],
      risk_indicators: ["foreign jurisdiction", "arbitration required"],
      standard_benchmark: "Ontario law, Ontario courts",
    },
    {
      type: "payment_terms",
      keywords: ["payment", "invoice", "net 30", "net 60"],
      risk_indicators: ["net 90+", "no late interest", "condition precedent"],
      standard_benchmark: "Net 30, 1.5% monthly late interest",
    },
  ],
};

/**
 * Playbook standards per contract type: required clauses and best practices
 * for Ontario legal practice.
 */
export const PLAYBOOK_STANDARDS: Record<
  ContractType,
  { required_clauses: string[]; best_practices: string[] }
> = {
  employment: {
    required_clauses: ["termination", "confidentiality", "ip_assignment"],
    best_practices: [
      "Include probation period",
      "ESA compliance clause",
      "Reasonable restrictive covenants",
    ],
  },
  commercial: {
    required_clauses: [
      "indemnification",
      "limitation_of_liability",
      "governing_law",
      "payment_terms",
    ],
    best_practices: [
      "Mutual indemnification",
      "Liability cap at 12 months fees",
      "Ontario governing law",
    ],
  },
  lease: {
    required_clauses: ["rent_review", "insurance", "assignment"],
    best_practices: [
      "Break clause after year 3",
      "CPI-capped rent review",
      "Assignment with consent",
    ],
  },
  nda: {
    required_clauses: ["confidentiality"],
    best_practices: [
      "Define confidential info clearly",
      "2-5 year term",
      "Mutual obligations",
    ],
  },
  services: {
    required_clauses: [
      "indemnification",
      "limitation_of_liability",
      "governing_law",
      "payment_terms",
    ],
    best_practices: [
      "Mutual indemnification",
      "Liability cap at 12 months fees",
      "Ontario governing law",
      "Clear scope of services definition",
    ],
  },
  purchase: {
    required_clauses: [
      "indemnification",
      "warranty",
      "governing_law",
      "payment_terms",
    ],
    best_practices: [
      "Mutual indemnification",
      "Liability cap at purchase price",
      "Ontario governing law",
      "Inspection and acceptance period",
    ],
  },
};
