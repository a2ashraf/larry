// Larry Billing Extension — Law Society of Ontario By-Law 9 Trust Compliance Rules

export interface TrustValidation {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validate a trust account transaction against Law Society of Ontario By-Law 9 rules.
 *
 * Rules enforced:
 * 1. No overdrafts — withdrawal cannot exceed current balance (By-Law 9, s. 6)
 * 2. Written authorization required for withdrawals (By-Law 9, s. 5)
 * 3. Positive amounts only
 * 4. Matter must be specified
 *
 * Warnings issued for:
 * - Balance dropping below $100 after withdrawal (retainer replenishment)
 * - Single deposit > $25,000 (PCMLTFA reporting obligations)
 */
export function validateTrustTransaction(
  transactionType: "deposit" | "withdrawal",
  amount: number,
  currentBalance: number,
  hasWrittenAuth: boolean,
  matter: string
): TrustValidation {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Rule 3: Positive amounts only
  if (amount <= 0) {
    errors.push("Transaction amount must be positive");
  }

  // Rule 4: Matter must be specified
  if (!matter || matter.trim() === "") {
    errors.push("Trust transaction must be associated with a specific matter");
  }

  // Rule 1: No overdrafts
  if (transactionType === "withdrawal" && amount > currentBalance) {
    errors.push("Trust account cannot be overdrawn (By-Law 9, s. 6)");
  }

  // Rule 2: Written authorization required for withdrawals
  if (transactionType === "withdrawal" && !hasWrittenAuth) {
    errors.push("Written authorization required for trust withdrawals (By-Law 9, s. 5)");
  }

  // Warning: Balance dropping below $100 after withdrawal
  if (transactionType === "withdrawal" && errors.length === 0) {
    const balanceAfter = currentBalance - amount;
    if (balanceAfter < 100) {
      warnings.push("Trust balance will be below $100 — verify if retainer replenishment needed");
    }
  }

  // Warning: Large deposit (PCMLTFA)
  if (transactionType === "deposit" && amount > 25000) {
    warnings.push("Large deposit — verify source and consider reporting obligations (PCMLTFA)");
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/** Ontario HST rate */
export const HST_RATE = 0.13;

/** Standard billing increment: 6-minute increments (0.1 hours) */
export const BILLING_INCREMENT = 0.1;

/**
 * Round hours up to the nearest billing increment (6-minute / 0.1h).
 * E.g., 0.15 -> 0.2, 0.3 -> 0.3, 0.01 -> 0.1
 */
export function roundToIncrement(hours: number): number {
  return Math.ceil(hours / BILLING_INCREMENT) * BILLING_INCREMENT;
}
