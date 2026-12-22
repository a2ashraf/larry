import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import type {
  SmallClaimsFormId,
  EmploymentLetterType,
  AffidavitData,
  FactumParts,
} from "./types.js";
import { SMALL_CLAIMS_FORMS } from "./types.js";
import * as fs from "fs";
import * as path from "path";

// ─── Workspace Path Resolution ──────────────────────────────────────────────

function resolveWorkspacePath(): string {
  const possiblePaths = [
    "/home/node/.openclaw/workspace",
    process.env.HOME ? path.join(process.env.HOME, ".openclaw", "workspace") : "",
    path.join(process.cwd(), "workspace"),
  ].filter(Boolean);

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) return p;
  }

  // Default fallback — create if needed
  const fallback = process.env.HOME
    ? path.join(process.env.HOME, ".openclaw", "workspace")
    : "/home/node/.openclaw/workspace";
  fs.mkdirSync(fallback, { recursive: true });
  return fallback;
}

// ─── Small Claims Form Generators ───────────────────────────────────────────

function generateSmallClaimsForm(formId: SmallClaimsFormId, data: Record<string, any>): string {
  const form = SMALL_CLAIMS_FORMS[formId];
  if (!form) {
    return `Unknown Small Claims form ID: ${formId}. Available forms: ${Object.keys(SMALL_CLAIMS_FORMS).join(", ")}`;
  }

  const courtLocation = data.court_location || "________________";
  const claimNumber = data.claim_number || "________________";
  const plaintiffName = data.plaintiff_name || "________________";
  const plaintiffAddress = data.plaintiff_address || "________________";
  const defendantName = data.defendant_name || "________________";
  const defendantAddress = data.defendant_address || "________________";
  const today = new Date().toISOString().split("T")[0];

  const header = `# ONTARIO COURT OF JUSTICE
## SMALL CLAIMS COURT

**${courtLocation} Small Claims Court**
**Claim No.:** ${claimNumber}

---

## Form ${formId} — ${form.name}

**Plaintiff:**
${plaintiffName}
${plaintiffAddress}

**Defendant:**
${defendantName}
${defendantAddress}

---
`;

  switch (formId) {
    case "1A":
      return generateForm1A(header, data, today);
    case "7A":
      return generateForm7A(header, data, today);
    case "9A":
      return generateForm9A(header, data, today);
    case "9B":
      return generateForm9B(header, data, today);
    case "10A":
      return generateForm10A(header, data, today);
    case "11B":
      return generateForm11B(header, data, today);
    default:
      return `Form ${formId} template not yet implemented.`;
  }
}

function generateForm1A(header: string, d: Record<string, any>, today: string): string {
  return `${header}
## PLAINTIFF'S CLAIM

**TO THE DEFENDANT(S):**

A LEGAL PROCEEDING HAS BEEN COMMENCED AGAINST YOU in the Small Claims Court. If you wish to dispute this claim, you or an Ontario lawyer acting on your behalf must prepare a Defence (Form 7A) and file it with the court within twenty (20) calendar days of being served with this Plaintiff's Claim.

IF YOU FAIL TO FILE A DEFENCE, JUDGMENT MAY BE ENTERED AGAINST YOU.

### Claim

1. The Plaintiff claims against the Defendant:

${d.relief_sought || "   (a) Payment in the amount of $__________ plus pre-judgment interest;\n   (b) Costs of this action;\n   (c) Such further and other relief as this Honourable Court deems just."}

**Note:** The Small Claims Court monetary jurisdiction is $35,000.00 exclusive of interest and costs.

### Reasons for Claim and Details

${d.claim_details || "2. [Set out the facts supporting the claim in consecutively numbered paragraphs]"}

### Documents and Evidence

${d.documents || "The following documents are relied upon in support of this claim:\n- [List attached documents]"}

### Additional Parties

${d.additional_parties || "There are no additional parties to this claim."}

Date: ${d.date || today}

_______________________________
${d.plaintiff_name || "________________"}
Plaintiff / Representative (Signature)

${d.representative_name ? `Representative: ${d.representative_name}\nLSUC#: ${d.lsuc_number || "________________"}\nAddress: ${d.representative_address || "________________"}\nTel: ${d.representative_phone || "________________"}\nEmail: ${d.representative_email || "________________"}` : ""}
`;
}

function generateForm7A(header: string, d: Record<string, any>, today: string): string {
  return `${header}
## DEFENCE

### Response to Claim

1. I/We dispute the Plaintiff's Claim in whole / in part.

${d.dispute_details || "2. The reasons for disputing the claim are as follows:\n\n   [Set out the facts of your defence in consecutively numbered paragraphs]"}

### Admissions

${d.admissions || "3. I/We admit the following facts alleged in the Plaintiff's Claim:\n\n   [Specify paragraphs admitted, if any, or state 'None']"}

### Counterclaim

${d.counterclaim ? `4. The Defendant counterclaims against the Plaintiff for:\n\n${d.counterclaim}` : "4. The Defendant does not counterclaim against the Plaintiff."}

### Documents

${d.documents || "The following documents are relied upon in support of this defence:\n- [List attached documents]"}

Date: ${d.date || today}

_______________________________
${d.defendant_name || "________________"}
Defendant / Representative (Signature)

${d.representative_name ? `Representative: ${d.representative_name}\nLSUC#: ${d.lsuc_number || "________________"}\nAddress: ${d.representative_address || "________________"}\nTel: ${d.representative_phone || "________________"}\nEmail: ${d.representative_email || "________________"}` : ""}
`;
}

function generateForm9A(header: string, d: Record<string, any>, today: string): string {
  return `${header}
## NOTICE OF MOTION

**TO:** ${d.served_on || "The Opposing Party"}

THE ${d.moving_party || "Plaintiff/Defendant"} will make a motion to the court on ${d.hearing_date || "________________"} at ${d.hearing_time || "________________"} or as soon after that time as the motion can be heard at the ${d.court_location || "________________"} Small Claims Court.

### Relief Sought

The following order is requested:

${d.relief_sought || "1. [Specify the order(s) requested]\n2. Costs of this motion.\n3. Such further and other relief as this Honourable Court deems just."}

### Grounds

The grounds for the motion are:

${d.grounds || "1. [Set out the grounds for the motion in consecutively numbered paragraphs]"}

### Materials Relied On

The following materials will be relied on at the hearing of the motion:

${d.materials || "1. Affidavit of [Name] sworn [Date]\n2. [List other supporting documents]"}

Date: ${d.date || today}

_______________________________
${d.moving_party_name || "________________"}
Moving Party (Signature)
`;
}

function generateForm9B(header: string, d: Record<string, any>, today: string): string {
  const deponentName = d.deponent_name || "________________";
  const city = d.city || "________";

  // Build numbered facts
  let factsText = "";
  if (d.facts && Array.isArray(d.facts)) {
    factsText = d.facts
      .map((fact: string, i: number) => `${i + 1}. ${fact}`)
      .join("\n\n");
  } else {
    factsText = d.facts_text || "1. [Set out facts in consecutively numbered paragraphs]";
  }

  // Build exhibit references
  let exhibitsText = "";
  if (d.exhibits && Array.isArray(d.exhibits)) {
    const exhibitLetters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    exhibitsText = d.exhibits
      .map(
        (exhibit: string, i: number) =>
          `${d.facts ? d.facts.length + i + 1 : i + 2}. Attached hereto and marked as Exhibit "${exhibitLetters[i] || i + 1}" is ${exhibit}.`
      )
      .join("\n\n");
  }

  return `${header}
## AFFIDAVIT

**AFFIDAVIT OF ${deponentName.toUpperCase()}**

I, ${deponentName}, of the City of ${city}, in the Province of Ontario, MAKE OATH AND SAY:

${factsText}

${exhibitsText ? `\n${exhibitsText}\n` : ""}
---

**SWORN** before me at the City of ${city}, in the Province of Ontario, this _____ day of ________________, 20____.

_______________________________
${d.commissioner || "A Commissioner for Taking Affidavits"}
(or as may be)

_______________________________
${deponentName}
Deponent
`;
}

function generateForm10A(header: string, d: Record<string, any>, today: string): string {
  // Build terms
  let termsText = "";
  if (d.terms && Array.isArray(d.terms)) {
    termsText = d.terms
      .map((term: string, i: number) => `${i + 1}. ${term}`)
      .join("\n\n");
  } else {
    termsText = d.terms_text || "1. [Set out the agreed terms in consecutively numbered paragraphs]";
  }

  // Payment schedule
  let paymentText = "";
  if (d.payment_schedule) {
    paymentText = `\n### Payment Schedule\n\n${d.payment_schedule}`;
  } else if (d.total_amount) {
    paymentText = `\n### Payment Schedule\n\nThe Defendant shall pay the Plaintiff the total sum of $${d.total_amount}${d.payment_method ? ` by ${d.payment_method}` : ""}.${d.payment_dates ? `\n\nPayments shall be made as follows:\n${d.payment_dates}` : ""}`;
  }

  return `${header}
## TERMS OF SETTLEMENT

The parties agree to settle this claim on the following terms:

${termsText}
${paymentText}

### Consequences of Default

${d.default_consequences || "If a party fails to comply with these terms, the other party may:\n(a) Make a motion to the court for judgment in the terms of this settlement; or\n(b) Continue the proceeding as if there were no settlement."}

### Release

${d.release_clause || "Upon full compliance with the above terms, the Plaintiff releases the Defendant from any and all claims arising from the subject matter of this proceeding."}

Date: ${d.date || today}

_______________________________
${d.plaintiff_name || "________________"}
Plaintiff (Signature)

_______________________________
${d.defendant_name || "________________"}
Defendant (Signature)
`;
}

function generateForm11B(header: string, d: Record<string, any>, today: string): string {
  const claimAmount = d.claim_amount || "________________";
  const interestRate = d.interest_rate || "the Courts of Justice Act rate";
  const interestFrom = d.interest_from || "the date of default";

  return `${header}
## DEFAULT JUDGMENT

The Defendant(s) having been served with the Plaintiff's Claim and having failed to file a Defence within the prescribed time,

**IT IS ORDERED** that judgment be entered against the Defendant(s) as follows:

### Amount

1. The Defendant shall pay to the Plaintiff the sum of **$${claimAmount}**.

### Pre-Judgment Interest

2. Pre-judgment interest is calculated as follows:

   - Principal amount: $${claimAmount}
   - Interest rate: ${interestRate}
   - Interest calculated from: ${interestFrom}
   - Interest calculated to: ${d.interest_to || today}
   - Total pre-judgment interest: $${d.interest_amount || "________________"}

### Post-Judgment Interest

3. Post-judgment interest at the rate of ${d.post_judgment_rate || "the Courts of Justice Act rate"} per annum from the date of this order.

### Costs

4. Costs in the amount of $${d.costs || "________________"} (including filing fee and service costs).

### Total Judgment

5. **Total amount owing: $${d.total_owing || "________________"}**

${d.additional_terms || ""}

Date of Default Judgment: ${d.judgment_date || today}

_______________________________
Clerk of the Small Claims Court
`;
}

// ─── Affidavit Generator ────────────────────────────────────────────────────

function generateAffidavit(
  deponentName: string,
  facts: string[],
  exhibits?: string[],
  courtFileNo?: string,
  matterTitle?: string,
  commissioner?: string
): string {
  let content = "";

  // Court heading if matter details provided
  if (matterTitle || courtFileNo) {
    content += `# ONTARIO COURT OF JUSTICE\n\n`;
    if (courtFileNo) content += `**Court File No.:** ${courtFileNo}\n\n`;
    if (matterTitle) content += `**${matterTitle}**\n\n`;
    content += `---\n\n`;
  }

  content += `## AFFIDAVIT OF ${deponentName.toUpperCase()}\n\n`;
  content += `I, ${deponentName}, of the City of ________, in the Province of Ontario, MAKE OATH AND SAY:\n\n`;

  // Numbered fact paragraphs
  facts.forEach((fact, i) => {
    content += `${i + 1}. ${fact}\n\n`;
  });

  // Exhibit references
  if (exhibits && exhibits.length > 0) {
    const exhibitLetters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    exhibits.forEach((exhibit, i) => {
      const letter = exhibitLetters[i] || `${i + 1}`;
      content += `${facts.length + i + 1}. Attached hereto and marked as Exhibit "${letter}" is ${exhibit}.\n\n`;
    });
  }

  content += `---\n\n`;
  content += `**SWORN** before me at the City of\n`;
  content += `________, in the Province of Ontario,\n`;
  content += `this _____ day of ________________, 20____.\n\n`;
  content += `_______________________________\n`;
  content += `${commissioner || "A Commissioner for Taking Affidavits"}\n`;
  content += `(or as may be)\n\n`;
  content += `_______________________________\n`;
  content += `${deponentName}\n`;
  content += `Deponent\n`;

  return content;
}

// ─── Motion Record Generator ────────────────────────────────────────────────

function generateMotionRecord(
  motionType: string,
  matterTitle: string,
  courtFileNo: string | undefined,
  reliefSought: string,
  grounds: string[],
  evidenceSummary: string,
  authorities?: string[]
): string {
  let content = "";

  content += `# MOTION RECORD\n\n`;
  content += `**${matterTitle}**\n`;
  if (courtFileNo) content += `**Court File No.:** ${courtFileNo}\n`;
  content += `\n---\n\n`;

  // Tab / Index
  content += `## TAB / INDEX\n\n`;
  content += `- **Tab 1:** Notice of Motion\n`;
  content += `- **Tab 2:** Affidavit in Support of Motion\n`;
  content += `- **Tab 3:** Draft Order\n`;
  if (authorities && authorities.length > 0) {
    content += `- **Tab 4:** Book of Authorities\n`;
    content += `- **Tab 5:** Factum of the Moving Party\n`;
  }
  content += `\n---\n\n`;

  // Tab 1: Notice of Motion (Form 37A)
  content += `## TAB 1 — NOTICE OF MOTION (FORM 37A)\n\n`;
  content += `### ${matterTitle}\n`;
  if (courtFileNo) content += `Court File No.: ${courtFileNo}\n`;
  content += `\n`;
  content += `**NOTICE OF MOTION**\n\n`;
  content += `The ${motionType} will be made before a Judge [or Master] on __________, 20____ at __________ a.m./p.m., or as soon after that time as the motion can be heard, at the courthouse at __________________.\n\n`;

  content += `### PROPOSED METHOD OF HEARING\n\n`;
  content += `The motion is to be heard: [ ] in writing / [ ] in person / [ ] by video conference / [ ] by telephone conference\n\n`;

  content += `### THE MOTION IS FOR\n\n`;
  content += `${reliefSought}\n\n`;

  content += `### THE GROUNDS FOR THE MOTION ARE\n\n`;
  grounds.forEach((ground, i) => {
    content += `${i + 1}. ${ground}\n\n`;
  });

  content += `### THE FOLLOWING DOCUMENTARY EVIDENCE WILL BE USED AT THE HEARING OF THE MOTION\n\n`;
  content += `${evidenceSummary}\n\n`;

  content += `Date: __________________\n\n`;
  content += `_______________________________\n`;
  content += `Lawyer for the Moving Party\n\n`;

  content += `---\n\n`;

  // Tab 2: Supporting Affidavit Outline
  content += `## TAB 2 — AFFIDAVIT IN SUPPORT OF MOTION\n\n`;
  content += `**[Affidavit of ________________]**\n\n`;
  content += `I, ________________, of the City of ________, in the Province of Ontario, MAKE OATH AND SAY:\n\n`;
  content += `1. I am the [plaintiff/defendant/applicant/respondent] in this matter and as such have personal knowledge of the matters deposed to herein.\n\n`;
  content += `2. [State facts relevant to the motion]\n\n`;
  content += `3. [Attach relevant exhibits]\n\n`;
  content += `4. I make this affidavit in support of a motion for [${motionType}] and for no improper purpose.\n\n`;
  content += `SWORN before me at the City of\n`;
  content += `________, in the Province of Ontario,\n`;
  content += `this _____ day of ________________, 20____.\n\n`;
  content += `_______________________________\n`;
  content += `Commissioner for Taking Affidavits\n\n`;
  content += `---\n\n`;

  // Tab 3: Draft Order
  content += `## TAB 3 — DRAFT ORDER\n\n`;
  content += `**${matterTitle}**\n`;
  if (courtFileNo) content += `Court File No.: ${courtFileNo}\n\n`;
  content += `**ORDER**\n\n`;
  content += `THIS MOTION, made by the ________________, for ${motionType}, was heard this _____ day of ________________, 20____, at the courthouse at ________________.\n\n`;
  content += `ON READING the Motion Record and on hearing the submissions of the parties,\n\n`;
  content += `**1. THIS COURT ORDERS** that ${reliefSought}\n\n`;
  content += `**2.** Costs of this motion are [fixed/payable forthwith/in the cause] in the amount of $________________.\n\n`;
  content += `Date: __________________\n\n`;
  content += `_______________________________\n`;
  content += `Judge / Master\n`;

  // Tab 4 & 5: Authorities and Factum (if complex)
  if (authorities && authorities.length > 0) {
    content += `\n---\n\n`;
    content += `## TAB 4 — BOOK OF AUTHORITIES\n\n`;
    content += `The Moving Party relies on the following authorities:\n\n`;
    authorities.forEach((auth, i) => {
      content += `${i + 1}. ${auth}\n`;
    });

    content += `\n---\n\n`;
    content += `## TAB 5 — FACTUM OF THE MOVING PARTY\n\n`;
    content += `**[To be completed — see draft_factum tool for full factum generation]**\n`;
  }

  return content;
}

// ─── Factum Generator ───────────────────────────────────────────────────────

function generateFactum(
  matterTitle: string,
  overview: string,
  facts: string,
  issues: string[],
  lawAndArgument: string,
  orderRequested: string,
  courtFileNo?: string
): string {
  let content = "";

  content += `# FACTUM OF THE MOVING PARTY\n\n`;
  content += `**${matterTitle}**\n`;
  if (courtFileNo) content += `**Court File No.:** ${courtFileNo}\n`;
  content += `\n---\n\n`;

  // PART I — OVERVIEW
  content += `## PART I — OVERVIEW\n\n`;
  content += `${overview}\n\n`;

  // PART II — FACTS
  content += `## PART II — FACTS\n\n`;
  content += `${facts}\n\n`;

  // PART III — ISSUES
  content += `## PART III — ISSUES\n\n`;
  content += `The following issues are raised by this motion:\n\n`;
  issues.forEach((issue, i) => {
    content += `${i + 1}. ${issue}\n\n`;
  });

  // PART IV — LAW AND ARGUMENT
  content += `## PART IV — LAW AND ARGUMENT\n\n`;
  content += `${lawAndArgument}\n\n`;

  // PART V — ORDER REQUESTED
  content += `## PART V — ORDER REQUESTED\n\n`;
  content += `${orderRequested}\n\n`;

  content += `---\n\n`;
  content += `ALL OF WHICH IS RESPECTFULLY SUBMITTED.\n\n`;
  content += `Date: __________________\n\n`;
  content += `_______________________________\n`;
  content += `Lawyer for the Moving Party\n`;

  return content;
}

// ─── Will Generator ─────────────────────────────────────────────────────────

function generateWill(
  testatorName: string,
  testatorAddress: string,
  executorName: string,
  executorAddress: string,
  bequests: Array<{ beneficiary: string; item_or_amount: string }>,
  residueBeneficiary: string,
  guardian?: string,
  alternateExecutor?: string
): string {
  let content = "";
  let articleNum = 1;

  content += `# LAST WILL AND TESTAMENT\n\n`;
  content += `# OF\n\n`;
  content += `# ${testatorName.toUpperCase()}\n\n`;
  content += `---\n\n`;

  // Revocation
  content += `## ARTICLE ${articleNum} — REVOCATION\n\n`;
  content += `I, ${testatorName}, of ${testatorAddress}, in the Province of Ontario, hereby revoke all former wills and codicils made by me and declare this to be my Last Will and Testament.\n\n`;
  articleNum++;

  // Executor Appointment
  content += `## ARTICLE ${articleNum} — APPOINTMENT OF ESTATE TRUSTEE\n\n`;
  content += `I appoint ${executorName}, of ${executorAddress}, to be the Estate Trustee (Executor) of this my Will.\n\n`;

  if (alternateExecutor) {
    content += `If ${executorName} is unable or unwilling to act or to continue to act as my Estate Trustee, I appoint ${alternateExecutor} to be the Estate Trustee of this my Will in their place.\n\n`;
  }

  content += `I give my Estate Trustee the following powers, to be exercised in their absolute discretion:\n\n`;
  content += `- To sell, call in and convert into money any part of my estate at such time or times, in such manner and upon such terms as my Estate Trustee shall in their absolute discretion decide upon, or to postpone such conversion of my estate or any part or parts thereof for such length of time as they may think best;\n`;
  content += `- To invest and reinvest funds of my estate in any investments authorized by law for the investment of trust funds, or in any other investments that my Estate Trustee in their absolute discretion considers advisable;\n`;
  content += `- To manage, operate, wind up, or carry on any business forming part of my estate;\n`;
  content += `- To retain without liability for loss or depreciation of value any asset of my estate in its current form;\n`;
  content += `- To exercise all rights and options available to a shareholder, bondholder, debenture holder or creditor of any corporation;\n`;
  content += `- To pay out of income or capital any amounts required for the proper maintenance, support, education and benefit of any beneficiary;\n`;
  content += `- To settle, compromise or abandon any claims in favour of or against my estate;\n`;
  content += `- To do all other acts and things necessary or advisable for the proper administration and distribution of my estate.\n\n`;
  articleNum++;

  // Specific Bequests
  if (bequests && bequests.length > 0) {
    content += `## ARTICLE ${articleNum} — SPECIFIC BEQUESTS\n\n`;
    content += `I direct my Estate Trustee to distribute the following specific bequests:\n\n`;
    bequests.forEach((bequest, i) => {
      content += `${i + 1}. To ${bequest.beneficiary}: ${bequest.item_or_amount}\n\n`;
    });
    articleNum++;
  }

  // Residue
  content += `## ARTICLE ${articleNum} — RESIDUE OF ESTATE\n\n`;
  content += `I give all the rest and residue of my property and estate, both real and personal, of every nature and kind and wheresoever situate, including any property over which I may have a general power of appointment, to ${residueBeneficiary}.\n\n`;
  articleNum++;

  // Survivorship
  content += `## ARTICLE ${articleNum} — SURVIVORSHIP\n\n`;
  content += `If any beneficiary named in this Will does not survive me by thirty (30) days, that beneficiary shall be deemed to have predeceased me for all purposes of this Will, and any gift to such beneficiary shall form part of the residue of my estate.\n\n`;
  articleNum++;

  // Guardian (if applicable)
  if (guardian) {
    content += `## ARTICLE ${articleNum} — GUARDIAN\n\n`;
    content += `If at my death any of my children are minors, I appoint ${guardian} to be the guardian of the person and property of my minor children. I express the wish that the guardian raise my children in a manner consistent with my values and beliefs.\n\n`;
    articleNum++;
  }

  // Attestation and Execution
  content += `## ATTESTATION\n\n`;
  content += `IN TESTIMONY WHEREOF I have to this my Last Will and Testament, written upon this and the preceding pages, subscribed my name this _____ day of ________________, 20____.\n\n`;
  content += `_______________________________\n`;
  content += `${testatorName}\n`;
  content += `Testator\n\n`;

  content += `**SIGNED, PUBLISHED AND DECLARED** by the said ${testatorName} as and for the Testator's Last Will and Testament, in the presence of us, both present at the same time, who at the Testator's request and in the Testator's presence and in the presence of each other, have subscribed our names as witnesses:\n\n`;

  content += `**Witness 1:**\n\n`;
  content += `_______________________________\n`;
  content += `Signature\n\n`;
  content += `Name: ________________\n`;
  content += `Address: ________________\n`;
  content += `Occupation: ________________\n\n`;

  content += `**Witness 2:**\n\n`;
  content += `_______________________________\n`;
  content += `Signature\n\n`;
  content += `Name: ________________\n`;
  content += `Address: ________________\n`;
  content += `Occupation: ________________\n\n`;

  content += `---\n\n`;

  // Affidavit of Execution (Form 74.4)
  content += `## AFFIDAVIT OF EXECUTION (Form 74.4)\n\n`;
  content += `### ONTARIO SUPERIOR COURT OF JUSTICE\n\n`;
  content += `**IN THE MATTER OF** the Last Will and Testament of ${testatorName.toUpperCase()}\n\n`;
  content += `### AFFIDAVIT OF EXECUTION\n\n`;
  content += `I, ________________ [name of witness], of the ________________ of ________________, in the Province of Ontario, MAKE OATH AND SAY:\n\n`;
  content += `1. On ________________, 20____, I was present and saw the document marked as Exhibit "A" to this affidavit executed by ${testatorName} (the "Testator").\n\n`;
  content += `2. The Testator executed the document in the presence of myself and ________________ [name of other witness]. We were both present at the same time, and signed the document as witnesses in the Testator's presence.\n\n`;
  content += `3. At the time of execution, to the best of my knowledge and belief, the Testator was at least 18 years of age, was of sound mind, memory and understanding, and was not acting under any form of duress, undue influence or misrepresentation.\n\n`;

  content += `SWORN before me at the ________________\n`;
  content += `of ________________, in the Province of\n`;
  content += `Ontario, this _____ day of ________________, 20____.\n\n`;
  content += `_______________________________\n`;
  content += `A Commissioner for Taking Affidavits\n\n`;
  content += `_______________________________\n`;
  content += `Witness (Signature)\n`;

  return content;
}

// ─── Employment Letter Generator ────────────────────────────────────────────

function generateEmploymentLetter(
  letterType: EmploymentLetterType,
  employeeName: string,
  position: string,
  companyName: string,
  data: Record<string, any>
): string {
  const today = new Date().toISOString().split("T")[0];

  switch (letterType) {
    case "offer":
      return generateOfferLetter(employeeName, position, companyName, data, today);
    case "termination_with_cause":
      return generateTerminationWithCause(employeeName, position, companyName, data, today);
    case "termination_without_cause":
      return generateTerminationWithoutCause(employeeName, position, companyName, data, today);
    case "severance":
      return generateSeveranceLetter(employeeName, position, companyName, data, today);
    case "resignation_acceptance":
      return generateResignationAcceptance(employeeName, position, companyName, data, today);
    default:
      return `Unknown employment letter type: ${letterType}`;
  }
}

function generateOfferLetter(
  name: string,
  position: string,
  company: string,
  d: Record<string, any>,
  today: string
): string {
  return `**${company}**

${d.company_address || "[Company Address]"}

${today}

**PRIVATE AND CONFIDENTIAL**

${name}
${d.employee_address || "[Employee Address]"}

Dear ${name},

**Re: Offer of Employment**

We are pleased to offer you the position of **${position}** with ${company}, subject to the following terms and conditions:

### 1. Start Date

Your employment will commence on **${d.start_date || "________________"}**.

### 2. Compensation

Your annual base salary will be **$${d.salary ? d.salary.toLocaleString() : "________________"}**, payable in accordance with the Company's regular payroll schedule, less applicable statutory deductions.

${d.bonus ? `You will also be eligible for a discretionary annual bonus of up to ${d.bonus}, subject to the terms of the Company's bonus plan and individual and company performance.` : ""}

### 3. Benefits

You will be eligible to participate in the Company's group benefits plan, subject to the terms and conditions of the applicable plan documents and any waiting periods. ${d.benefits_details || "Details of the benefits plan will be provided to you on your start date."}

### 4. Vacation

You will be entitled to **${d.vacation_weeks || "two (2)"} weeks** of paid vacation per calendar year, prorated for any partial year of employment, in accordance with the Employment Standards Act, 2000.

### 5. Probationary Period

Your employment will be subject to a probationary period of **${d.probation_months || "three (3)"} months** from your start date. During this period, either party may terminate the employment relationship with one (1) week's written notice or pay in lieu thereof.

### 6. Termination

Following the probationary period, the Company may terminate your employment at any time without cause by providing you with notice of termination, pay in lieu of notice, and/or severance pay (if applicable) in accordance with the Employment Standards Act, 2000 (Ontario) and any other minimum statutory entitlements.

### 7. Confidentiality and Intellectual Property

As a condition of employment, you will be required to execute the Company's standard Confidentiality and Intellectual Property Agreement.

### 8. Conditions of Employment

This offer is conditional upon:

- Satisfactory reference checks;
- Confirmation of your eligibility to work in Canada;
${d.additional_conditions || "- [Any additional conditions]"}

### 9. Governing Law

This offer and your employment shall be governed by the laws of the Province of Ontario and the federal laws of Canada applicable therein.

This offer is open for acceptance until **${d.acceptance_deadline || "________________"}**. Please confirm your acceptance by signing below and returning a copy of this letter.

We look forward to welcoming you to the team.

Yours truly,

_______________________________
${d.signatory_name || "[Authorized Signatory]"}
${d.signatory_title || "[Title]"}
${company}

---

**ACCEPTANCE**

I, ${name}, accept the above offer of employment on the terms and conditions set out herein.

_______________________________
Signature

Date: ________________
`;
}

function generateTerminationWithCause(
  name: string,
  position: string,
  company: string,
  d: Record<string, any>,
  today: string
): string {
  return `**${company}**

${d.company_address || "[Company Address]"}

${today}

**PERSONAL AND CONFIDENTIAL**

${name}
${d.employee_address || "[Employee Address]"}

Dear ${name},

**Re: Termination of Employment for Cause**

This letter confirms that your employment with ${company} as ${position} is terminated for cause, effective **immediately** as of the date of this letter.

### Reason for Termination

Your employment is being terminated for the following reason(s):

${d.termination_reason || "[Set out the specific grounds constituting just cause]"}

### Final Pay

You will receive your final pay for all hours worked up to and including your last day of employment, together with any outstanding vacation pay accrued but unused, less applicable statutory deductions. Your final pay will be issued on the next regular pay date.

### Record of Employment

A Record of Employment (ROE) will be issued within the time frame required by law.

### Return of Property

You are required to return all company property in your possession, including but not limited to keys, access cards, electronic devices, documents, and confidential information, within **five (5) business days** of the date of this letter.

### Continuing Obligations

Please be reminded that your obligations under any confidentiality, non-solicitation, or intellectual property agreements survive the termination of your employment.

${d.additional_terms || ""}

Yours truly,

_______________________________
${d.signatory_name || "[Authorized Signatory]"}
${d.signatory_title || "[Title]"}
${company}
`;
}

function generateTerminationWithoutCause(
  name: string,
  position: string,
  company: string,
  d: Record<string, any>,
  today: string
): string {
  const noticePeriod = d.notice_period || "________________";
  const endDate = d.end_date || "________________";

  return `**${company}**

${d.company_address || "[Company Address]"}

${today}

**PERSONAL AND CONFIDENTIAL**

${name}
${d.employee_address || "[Employee Address]"}

Dear ${name},

**Re: Termination of Employment Without Cause**

We regret to inform you that your employment with ${company} as ${position} is being terminated without cause.

### Effective Date

Your last day of active employment will be **${endDate}**.

### Notice and Pay in Lieu

In accordance with the Employment Standards Act, 2000 (Ontario), you are entitled to the following minimum statutory entitlements:

- **Notice period / Pay in lieu of notice:** ${noticePeriod}
${d.severance_weeks ? `- **Statutory severance pay:** ${d.severance_weeks} weeks (based on your years of service and the applicable provisions of the ESA)` : "- Statutory severance pay: To be calculated based on your years of service, if applicable under the ESA"}

${d.working_notice ? `You will continue to work during the notice period and your employment will end on ${endDate}.` : `In lieu of working notice, you will receive pay in lieu of notice equivalent to ${noticePeriod} of your regular compensation.`}

### Continuation of Benefits

Your group benefits coverage will continue through **${d.benefits_end_date || "the end of the notice period"}**, subject to the terms of the applicable plan.

### Final Pay

Your final pay, including any outstanding vacation pay, will be calculated and paid in accordance with the ESA.

### Record of Employment

A Record of Employment (ROE) will be issued within the time frame required by law.

### Release

${d.release_required ? `We are prepared to offer you an additional [separation payment / enhanced package] in exchange for the execution of a full and final release. The details of this offer will be provided under separate cover. You are encouraged to seek independent legal advice before signing any release.` : `No additional separation payment beyond your statutory entitlements is being offered at this time.`}

### Return of Property

Please return all company property within **five (5) business days** of your last day of employment.

We wish you the best in your future endeavours.

Yours truly,

_______________________________
${d.signatory_name || "[Authorized Signatory]"}
${d.signatory_title || "[Title]"}
${company}
`;
}

function generateSeveranceLetter(
  name: string,
  position: string,
  company: string,
  d: Record<string, any>,
  today: string
): string {
  const severanceWeeks = d.severance_weeks || "________________";
  const salary = d.salary || 0;
  const severanceAmount = salary && d.severance_weeks
    ? ((salary / 52) * d.severance_weeks).toFixed(2)
    : "________________";

  return `**${company}**

${d.company_address || "[Company Address]"}

${today}

**PERSONAL AND CONFIDENTIAL — WITHOUT PREJUDICE**

${name}
${d.employee_address || "[Employee Address]"}

Dear ${name},

**Re: Severance Offer**

Further to our letter of ${d.termination_date || "________________"} regarding the termination of your employment as ${position}, we are writing to present a severance offer.

### Severance Package

In consideration for the execution of the enclosed Release, ${company} offers the following:

**1. Severance Payment**

A total severance payment of **${severanceWeeks} weeks' pay**, calculated as follows:

- Annual salary: $${salary ? salary.toLocaleString() : "________________"}
- Weekly rate: $${salary ? (salary / 52).toFixed(2) : "________________"}
- Severance weeks: ${severanceWeeks}
- **Total gross severance: $${severanceAmount}**

${d.payment_method === "salary_continuation"
    ? `The severance will be paid by salary continuation on the Company's regular payroll schedule, less applicable statutory deductions, commencing on ${d.payment_start || "________________"}.`
    : `The severance will be paid as a lump sum, less applicable statutory deductions, within ${d.payment_timing || "ten (10) business days"} of the Company's receipt of the executed Release.`}

**2. Continuation of Benefits**

Your group benefits coverage will continue for a period of **${d.benefits_continuation || severanceWeeks + " weeks"}** from your last day of active employment, or until you secure comparable coverage through a new employer, whichever occurs first.

**3. Outplacement Services**

${d.outplacement ? `The Company will provide outplacement counselling services through ${d.outplacement}.` : "No outplacement services are being offered at this time."}

### Release

Payment of the severance package described above is conditional upon the execution of the enclosed full and final Release, which includes:

- A release of all claims arising from your employment and the termination thereof;
- Mutual non-disparagement obligations;
- Confidentiality of the terms of this agreement;
${d.non_compete ? `- Non-competition and non-solicitation obligations for a period of ${d.non_compete};` : ""}

### Acceptance Period

This offer is open for acceptance for a period of **${d.acceptance_period || "seven (7) calendar days"}** from the date of this letter.

### Independent Legal Advice

We strongly encourage you to obtain independent legal advice before executing the Release. ${d.legal_fee_contribution ? `The Company will contribute up to $${d.legal_fee_contribution} toward your independent legal advice costs upon execution of the Release.` : ""}

Yours truly,

_______________________________
${d.signatory_name || "[Authorized Signatory]"}
${d.signatory_title || "[Title]"}
${company}

---

**ACKNOWLEDGMENT AND ACCEPTANCE**

I, ${name}, acknowledge that I have read and understood this letter and the enclosed Release. I have had the opportunity to obtain independent legal advice. I accept the severance offer on the terms set out herein.

_______________________________
Signature

Date: ________________
`;
}

function generateResignationAcceptance(
  name: string,
  position: string,
  company: string,
  d: Record<string, any>,
  today: string
): string {
  return `**${company}**

${d.company_address || "[Company Address]"}

${today}

${name}
${d.employee_address || "[Employee Address]"}

Dear ${name},

**Re: Acceptance of Resignation**

This letter acknowledges and accepts your resignation from the position of **${position}** with ${company}, as communicated on ${d.resignation_date || "________________"}.

### Last Day of Employment

Your last day of employment will be **${d.end_date || "________________"}**${d.notice_period ? `, reflecting the ${d.notice_period} notice period` : ""}.

### Final Pay

Your final pay, including:

- Compensation through your last day of employment;
- Any accrued but unused vacation pay;
- Any outstanding expense reimbursements;

will be processed on the next regular pay date following your last day, less applicable statutory deductions.

### Benefits

Your participation in the Company's group benefits plan will end on **${d.benefits_end_date || "your last day of employment"}**. Information regarding conversion options, if available, will be provided by the benefits administrator.

### Record of Employment

A Record of Employment (ROE) will be issued within the time frame required by law.

### Exit Obligations

Please ensure the following are completed by your last day:

1. Return all Company property (keys, access cards, laptop, phone, documents);
2. Complete any required knowledge transfer or handover activities;
3. Delete any Company confidential information from personal devices;
${d.exit_interview ? `4. Attend an exit interview with ${d.exit_interview};` : ""}

### Continuing Obligations

Please be reminded that any confidentiality, intellectual property, and non-solicitation obligations under your employment agreement survive the end of your employment.

We thank you for your contributions to ${company} and wish you every success in your future endeavours.

Yours truly,

_______________________________
${d.signatory_name || "[Authorized Signatory]"}
${d.signatory_title || "[Title]"}
${company}
`;
}

// ─── Plugin Registration ────────────────────────────────────────────────────

const plugin = {
  id: "larry-drafting",
  name: "Larry Drafting Tools",
  description: "Enhanced document drafting — Small Claims forms, affidavits, motion records, factums, wills, employment letters, DOCX export",
  configSchema: {
    type: "object" as const,
    additionalProperties: false,
    properties: {},
  },

  register(api: OpenClawPluginApi) {
    const logger = api.logger;

    logger.info("Larry Drafting extension loading...");

    // ── Tool 1: fill_small_claims_form ────────────────────────────────────

    api.registerTool({
      name: "fill_small_claims_form",
      description:
        "Generate the content of an Ontario Small Claims Court form with provided data. Supports forms: 1A (Plaintiff's Claim), 7A (Defence), 9A (Notice of Motion), 9B (Affidavit), 10A (Terms of Settlement), 11B (Default Judgment). Returns formatted text following the official form structure. Small Claims Court handles claims up to $35,000.",
      parameters: {
        type: "object",
        properties: {
          form_id: {
            type: "string",
            description: "Small Claims Court form identifier",
            enum: ["1A", "7A", "9A", "9B", "10A", "11B"],
          },
          data: {
            type: "object",
            description:
              "Form field data. Common fields: court_location, claim_number, plaintiff_name, plaintiff_address, defendant_name, defendant_address. Form-specific fields: 1A (relief_sought, claim_details, documents, representative_name), 7A (dispute_details, admissions, counterclaim), 9A (moving_party, hearing_date, hearing_time, relief_sought, grounds, materials, served_on), 9B (deponent_name, city, facts array, exhibits array, commissioner), 10A (terms array, total_amount, payment_schedule, payment_dates, default_consequences, release_clause), 11B (claim_amount, interest_rate, interest_from, interest_amount, costs, total_owing).",
          },
        },
        required: ["form_id", "data"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const formId = args.form_id as SmallClaimsFormId;
          if (!SMALL_CLAIMS_FORMS[formId]) {
            return {
              content: [
                {
                  type: "text",
                  text: `Unknown form ID: ${formId}. Available Small Claims forms: ${Object.entries(SMALL_CLAIMS_FORMS).map(([id, f]) => `${id} (${f.name})`).join(", ")}`,
                },
              ],
            };
          }
          const data = args.data || {};
          const content = generateSmallClaimsForm(formId, data);
          return {
            content: [{ type: "text", text: content }],
          };
        } catch (err: any) {
          return {
            content: [{ type: "text", text: `Error generating form: ${err.message}` }],
          };
        }
      },
    });

    // ── Tool 2: draft_affidavit ───────────────────────────────────────────

    api.registerTool({
      name: "draft_affidavit",
      description:
        "Generate a complete Ontario affidavit with numbered fact paragraphs, exhibit references, jurat, and signature lines. Follows the standard Ontario affidavit format with proper legal language.",
      parameters: {
        type: "object",
        properties: {
          deponent_name: {
            type: "string",
            description: "Full legal name of the person swearing the affidavit",
          },
          facts: {
            type: "array",
            items: { type: "string" },
            description:
              "Array of fact statements — each becomes a numbered paragraph in the affidavit (e.g., ['I am the plaintiff in this matter', 'On January 1, 2026, the defendant...'])",
          },
          exhibits: {
            type: "array",
            items: { type: "string" },
            description:
              "Optional array of exhibit descriptions — each gets a letter reference (e.g., ['a copy of the contract dated January 1, 2026', 'photographs of the damage'])",
          },
          court_file_no: {
            type: "string",
            description: "Court file number (optional — included in heading if provided)",
          },
          matter_title: {
            type: "string",
            description: "Matter title, e.g., 'Smith v. Jones' (optional — included in heading if provided)",
          },
          commissioner: {
            type: "string",
            description: "Name of the commissioner for taking affidavits (optional — defaults to generic)",
          },
        },
        required: ["deponent_name", "facts"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const content = generateAffidavit(
            args.deponent_name,
            args.facts,
            args.exhibits,
            args.court_file_no,
            args.matter_title,
            args.commissioner
          );
          return {
            content: [{ type: "text", text: content }],
          };
        } catch (err: any) {
          return {
            content: [{ type: "text", text: `Error drafting affidavit: ${err.message}` }],
          };
        }
      },
    });

    // ── Tool 3: draft_motion_record ───────────────────────────────────────

    api.registerTool({
      name: "draft_motion_record",
      description:
        "Generate a complete Ontario motion record structure including: Tab/Index page, Notice of Motion (Form 37A), supporting affidavit outline, draft order, and (for complex motions) a factum outline with book of authorities. Use this for Superior Court or Small Claims Court motions.",
      parameters: {
        type: "object",
        properties: {
          motion_type: {
            type: "string",
            description: "Type of motion (e.g., 'summary judgment', 'striking pleadings', 'adjournment', 'production of documents', 'contempt')",
          },
          matter_title: {
            type: "string",
            description: "Matter title (e.g., 'Smith v. Jones')",
          },
          court_file_no: {
            type: "string",
            description: "Court file number (optional)",
          },
          relief_sought: {
            type: "string",
            description: "Specific relief/order being requested from the court",
          },
          grounds: {
            type: "array",
            items: { type: "string" },
            description: "Array of grounds supporting the motion (each becomes a numbered paragraph)",
          },
          evidence_summary: {
            type: "string",
            description: "Summary of the documentary evidence to be relied upon at the hearing",
          },
          authorities: {
            type: "array",
            items: { type: "string" },
            description: "Optional array of case law and statutory authorities relied upon (triggers Book of Authorities and Factum tabs)",
          },
        },
        required: ["motion_type", "matter_title", "relief_sought", "grounds", "evidence_summary"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const content = generateMotionRecord(
            args.motion_type,
            args.matter_title,
            args.court_file_no,
            args.relief_sought,
            args.grounds,
            args.evidence_summary,
            args.authorities
          );
          return {
            content: [{ type: "text", text: content }],
          };
        } catch (err: any) {
          return {
            content: [{ type: "text", text: `Error drafting motion record: ${err.message}` }],
          };
        }
      },
    });

    // ── Tool 4: draft_factum ──────────────────────────────────────────────

    api.registerTool({
      name: "draft_factum",
      description:
        "Generate a complete 5-part factum (written legal argument) for an Ontario court proceeding. Structure: Part I (Overview), Part II (Facts), Part III (Issues), Part IV (Law and Argument with case citations), Part V (Order Requested). Follows the standard Ontario factum format.",
      parameters: {
        type: "object",
        properties: {
          matter_title: {
            type: "string",
            description: "Matter title (e.g., 'Smith v. Jones')",
          },
          overview: {
            type: "string",
            description: "Concise 1-2 paragraph summary of the case and the position being advanced",
          },
          facts: {
            type: "string",
            description: "Chronological statement of facts with paragraph numbers (the full narrative, not an array)",
          },
          issues: {
            type: "array",
            items: { type: "string" },
            description: "Array of legal issues to be determined (each becomes a numbered issue)",
          },
          law_and_argument: {
            type: "string",
            description: "Legal analysis and argument, organized by issue, with case law citations",
          },
          order_requested: {
            type: "string",
            description: "Specific order(s) being requested from the court",
          },
          court_file_no: {
            type: "string",
            description: "Court file number (optional)",
          },
        },
        required: ["matter_title", "overview", "facts", "issues", "law_and_argument", "order_requested"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const content = generateFactum(
            args.matter_title,
            args.overview,
            args.facts,
            args.issues,
            args.law_and_argument,
            args.order_requested,
            args.court_file_no
          );
          return {
            content: [{ type: "text", text: content }],
          };
        } catch (err: any) {
          return {
            content: [{ type: "text", text: `Error drafting factum: ${err.message}` }],
          };
        }
      },
    });

    // ── Tool 5: draft_will ────────────────────────────────────────────────

    api.registerTool({
      name: "draft_will",
      description:
        "Generate a simple Ontario Last Will and Testament with: revocation clause, executor appointment with investment and management powers, specific bequests, residue clause, 30-day survivorship clause, guardian clause (if applicable), attestation clause with two witness lines, and Form 74.4 Affidavit of Execution. IMPORTANT: Always advise the client to have the will reviewed by a licensed lawyer before execution.",
      parameters: {
        type: "object",
        properties: {
          testator_name: {
            type: "string",
            description: "Full legal name of the person making the will",
          },
          testator_address: {
            type: "string",
            description: "Full address of the testator (e.g., '123 Main St, Toronto, Ontario')",
          },
          executor_name: {
            type: "string",
            description: "Full legal name of the appointed executor (estate trustee)",
          },
          executor_address: {
            type: "string",
            description: "Full address of the executor",
          },
          bequests: {
            type: "array",
            items: {
              type: "object",
              properties: {
                beneficiary: { type: "string", description: "Name of beneficiary" },
                item_or_amount: { type: "string", description: "Specific item or dollar amount" },
              },
              required: ["beneficiary", "item_or_amount"],
            },
            description: "Array of specific bequests (each with beneficiary and item_or_amount)",
          },
          residue_beneficiary: {
            type: "string",
            description: "Beneficiary who receives the residue of the estate (everything not specifically bequeathed)",
          },
          guardian: {
            type: "string",
            description: "Optional — guardian for minor children (include full name and relationship)",
          },
          alternate_executor: {
            type: "string",
            description: "Optional — alternate executor if the primary executor is unable or unwilling to act",
          },
        },
        required: ["testator_name", "testator_address", "executor_name", "executor_address", "bequests", "residue_beneficiary"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const content = generateWill(
            args.testator_name,
            args.testator_address,
            args.executor_name,
            args.executor_address,
            args.bequests,
            args.residue_beneficiary,
            args.guardian,
            args.alternate_executor
          );

          const disclaimer = `\n\n---\n\n**IMPORTANT DISCLAIMER:** This is a draft will generated for review purposes only. It must be reviewed by a licensed Ontario lawyer before execution. Wills involve complex legal considerations including tax planning, estate administration, and compliance with the Succession Law Reform Act (Ontario). Improper execution may render the will invalid.`;

          return {
            content: [{ type: "text", text: content + disclaimer }],
          };
        } catch (err: any) {
          return {
            content: [{ type: "text", text: `Error drafting will: ${err.message}` }],
          };
        }
      },
    });

    // ── Tool 6: generate_employment_letter ────────────────────────────────

    api.registerTool({
      name: "generate_employment_letter",
      description:
        "Generate an Ontario-compliant employment letter. Types: offer (with compensation, benefits, probation, conditions), termination_with_cause (immediate effect, reason, final pay, ROE), termination_without_cause (ESA minimums, notice/pay in lieu, benefits continuation, release), severance (weeks calculation, lump sum vs salary continuation, release, mutual NDA), resignation_acceptance (acknowledge, last day, final pay, exit obligations). All letters reference the Employment Standards Act, 2000 (Ontario) where applicable.",
      parameters: {
        type: "object",
        properties: {
          letter_type: {
            type: "string",
            description: "Type of employment letter",
            enum: ["offer", "termination_with_cause", "termination_without_cause", "severance", "resignation_acceptance"],
          },
          employee_name: {
            type: "string",
            description: "Full name of the employee",
          },
          position: {
            type: "string",
            description: "Job title/position",
          },
          company_name: {
            type: "string",
            description: "Name of the employer/company",
          },
          start_date: {
            type: "string",
            description: "Employment start date (for offer letters)",
          },
          end_date: {
            type: "string",
            description: "Last day of employment (for termination/resignation)",
          },
          salary: {
            type: "number",
            description: "Annual salary amount (for offer and severance calculations)",
          },
          termination_reason: {
            type: "string",
            description: "Reason for termination (for termination_with_cause)",
          },
          severance_weeks: {
            type: "number",
            description: "Number of weeks of severance pay (for severance letters)",
          },
          notice_period: {
            type: "string",
            description: "Notice period (e.g., '2 weeks', '4 weeks') for termination/resignation",
          },
        },
        required: ["letter_type", "employee_name", "position", "company_name"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const letterType = args.letter_type as EmploymentLetterType;
          const validTypes: EmploymentLetterType[] = [
            "offer",
            "termination_with_cause",
            "termination_without_cause",
            "severance",
            "resignation_acceptance",
          ];
          if (!validTypes.includes(letterType)) {
            return {
              content: [
                {
                  type: "text",
                  text: `Unknown letter type: ${letterType}. Available types: ${validTypes.join(", ")}`,
                },
              ],
            };
          }

          // Pass through all extra args as data
          const data: Record<string, any> = { ...args };
          delete data.letter_type;
          delete data.employee_name;
          delete data.position;
          delete data.company_name;

          const content = generateEmploymentLetter(
            letterType,
            args.employee_name,
            args.position,
            args.company_name,
            data
          );

          return {
            content: [{ type: "text", text: content }],
          };
        } catch (err: any) {
          return {
            content: [{ type: "text", text: `Error generating employment letter: ${err.message}` }],
          };
        }
      },
    });

    // ── Tool 7: export_docx ───────────────────────────────────────────────

    api.registerTool({
      name: "export_docx",
      description:
        "Convert markdown content to a formatted .docx (Word) file with legal formatting: Times New Roman 12pt, double spacing, 1-inch margins, page numbers, header with title. Saves the file to the workspace Documents/ directory. Use this after generating any document content (forms, affidavits, letters, etc.) to produce a downloadable Word file.",
      parameters: {
        type: "object",
        properties: {
          title: {
            type: "string",
            description: "Document title (appears in the header of the Word document)",
          },
          content: {
            type: "string",
            description: "Markdown-formatted content to convert to DOCX",
          },
          filename: {
            type: "string",
            description: "Optional output filename (without .docx extension). Defaults to a sanitized version of the title.",
          },
        },
        required: ["title", "content"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const workspacePath = resolveWorkspacePath();

          // Dynamic import of docx-builder to handle missing docx package gracefully
          let buildDocx: typeof import("./docx-builder.js").buildDocx;
          let ensureDocumentsDir: typeof import("./docx-builder.js").ensureDocumentsDir;

          try {
            const builder = await import("./docx-builder.js");
            buildDocx = builder.buildDocx;
            ensureDocumentsDir = builder.ensureDocumentsDir;
          } catch (importErr: any) {
            return {
              content: [
                {
                  type: "text",
                  text: `The docx package is not available in this environment (${importErr.message}). The markdown content above can be manually converted to a Word document using any markdown-to-docx converter, or by pasting it into Google Docs or Microsoft Word.`,
                },
              ],
            };
          }

          const documentsDir = ensureDocumentsDir(workspacePath);

          // Generate filename
          const sanitizedTitle = (args.filename || args.title)
            .replace(/[^a-zA-Z0-9\s-_]/g, "")
            .replace(/\s+/g, "_")
            .slice(0, 100);
          const filename = `${sanitizedTitle}.docx`;
          const outputPath = path.join(documentsDir, filename);

          try {
            const filePath = await buildDocx(args.title, args.content, outputPath);

            // Get file size for confirmation
            const stats = fs.statSync(filePath);
            const sizeKb = (stats.size / 1024).toFixed(1);

            return {
              content: [
                {
                  type: "text",
                  text: `Document exported successfully.\n\n- **File:** ${filename}\n- **Path:** ${filePath}\n- **Size:** ${sizeKb} KB\n- **Format:** Times New Roman 12pt, double spacing, 1-inch margins\n\nThe file is ready for download or further editing in Microsoft Word or Google Docs.`,
                },
              ],
            };
          } catch (buildErr: any) {
            // Graceful fallback if docx package fails at build time
            return {
              content: [
                {
                  type: "text",
                  text: `Failed to build DOCX file: ${buildErr.message}\n\nThe docx package may not be properly installed in this environment. The markdown content can be manually converted to Word format by:\n1. Pasting the content into Google Docs\n2. Using an online markdown-to-docx converter (e.g., pandoc)\n3. Copying the formatted text from a markdown preview into Word`,
                },
              ],
            };
          }
        } catch (err: any) {
          return {
            content: [{ type: "text", text: `Error exporting document: ${err.message}` }],
          };
        }
      },
    });

    logger.info("Larry Drafting extension loaded — 7 tools registered");
  },
};

export default plugin;
