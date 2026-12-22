import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import type {
  ReadingLevel,
  CourtType,
  ProceedingStage,
  LegalClinic,
} from "./types.js";
import {
  ONTARIO_LEGAL_CLINICS,
  LAO_INCOME_THRESHOLDS,
  LEGAL_TERMS,
} from "./clinics-data.js";

// ── Self-Representation Guides ──────────────────────────────────────────────

interface StageGuide {
  title: string;
  steps: string;
}

type CourtGuides = Record<ProceedingStage, StageGuide>;

const SELF_REP_GUIDES: Record<CourtType, CourtGuides> = {
  small_claims: {
    filing: {
      title: "Filing a Small Claims Court Action in Ontario",
      steps: `## Filing a Small Claims Court Claim

### Overview
Small Claims Court handles civil disputes up to **$35,000** (not including interest and costs). It is designed to be accessible to self-represented parties.

### Step-by-Step Guide

1. **Determine if Small Claims Court is appropriate**
   - Your claim must be for $35,000 or less (excluding interest and costs)
   - Common claims: unpaid debts, property damage, breach of contract, return of personal property

2. **Identify the correct court location**
   - Generally, file at the court closest to where the defendant lives or carries on business, or where the event occurred
   - Find court locations: ontario.ca/page/small-claims-court

3. **Complete the Plaintiff's Claim (Form 7A)**
   - Download from ontariocourtforms.on.ca
   - Fill in your name and address (the plaintiff)
   - Fill in the defendant's full legal name and address
   - Describe your claim clearly: what happened, when, and how much you are owed
   - Attach copies of any key documents (contracts, invoices, photos)

4. **Filing fees**
   - **$102.00** if your claim is $500 or less
   - **$187.00** if your claim is over $500 up to $35,000
   - Fees may be waived if you cannot afford them (ask the clerk about a fee waiver)

5. **File the claim**
   - Bring or mail the completed form and copies to the Small Claims Court office
   - You need the original plus one copy for each defendant, plus one for yourself
   - The clerk will assign a claim number and seal the documents

6. **Serve the defendant**
   - You must serve the defendant within 6 months of filing
   - See the "Service" guide for acceptable methods

### Important Notes
- The court cannot order someone to do something (like fix a car). It can only order money payments.
- Interest can be claimed at the Courts of Justice Act rate (currently posted at ontario.ca)
- Consider sending a demand letter before filing to try to resolve the matter`,
    },
    service: {
      title: "Serving Documents in Small Claims Court",
      steps: `## Serving Documents in Small Claims Court

### Overview
After filing your claim, you must "serve" (deliver) the documents to the defendant. The court does NOT do this for you.

### Acceptable Methods of Service

1. **Personal service** (most reliable)
   - Hand the documents directly to the defendant
   - If the defendant is a corporation, serve a director, officer, or person in charge at the place of business
   - You cannot serve the documents yourself; use a friend, family member, or process server

2. **Service by mail (registered or regular)**
   - Mail to the defendant's last known address
   - Add 20 days to any deadline if served by mail

3. **Service by courier**
   - Use a commercial courier service
   - Add 5 days to any deadline if served by courier

4. **Alternatives if you cannot find the defendant**
   - Motion to the court for substitutional service (e.g., service by email or posting)

### Completing the Affidavit of Service (Form 8A)

1. Download Form 8A from ontariocourtforms.on.ca
2. Fill in: who was served, when, where, and how
3. The person who served the documents must sign the affidavit before a commissioner of oaths (available free at the court office)
4. File the completed Form 8A with the court

### Timelines After Service
- The defendant has **20 days** from service to file a Defence (Form 9A)
- If served by mail, add 20 days (total 40 days)
- If the defendant does not respond, you can request a default judgment

### Important Notes
- Keep proof of service; you will need it if the defendant does not respond
- If service was not done properly, the court may not accept your case`,
    },
    hearing: {
      title: "Preparing for a Small Claims Court Hearing",
      steps: `## Preparing for a Small Claims Court Hearing

### Before the Hearing

1. **Settlement Conference (mandatory)**
   - Before trial, a judge will hold a settlement conference to try to resolve the case
   - Bring all your documents and be prepared to discuss settlement
   - If no settlement, the judge will set a trial date

2. **Organize your evidence**
   - Make 3 copies of all documents: one for you, one for the other side, one for the judge
   - Organize chronologically with tabs or labels
   - Key documents: contracts, receipts, photos, emails, text messages, repair estimates

3. **Prepare your witnesses**
   - Witnesses must have personal knowledge of the facts
   - If a witness will not attend voluntarily, get a Summons to Witness (Form 18A) from the court
   - You must pay the witness $6.00 attendance money plus travel costs

4. **Prepare your presentation**
   - Write out the key points of your story in order
   - Practice telling your story clearly and briefly
   - Focus on facts, not emotions

### At the Hearing

5. **Arrive early**
   - Dress appropriately (business casual minimum)
   - Bring all original documents
   - Check the docket (posted outside the courtroom) for your case

6. **Order of proceedings**
   - The plaintiff presents their case first
   - You will be sworn in and tell your story to the judge
   - The defendant (or their representative) can cross-examine you
   - Then your witnesses testify and can be cross-examined
   - The defendant presents their case and witnesses
   - You can cross-examine the defendant and their witnesses
   - Each side gives a brief closing statement

7. **Tips for presenting your case**
   - Address the judge as "Your Honour"
   - Stand when speaking to the judge
   - Speak clearly and stick to the facts
   - Do not interrupt the other side; you will have your turn
   - When cross-examining, ask questions (not statements)
   - Refer to specific documents by their exhibit number

8. **The decision**
   - The judge may give a decision immediately or "reserve" it (mail it later)
   - The decision is final unless appealed within 30 days`,
    },
    enforcement: {
      title: "Enforcing a Small Claims Court Judgment",
      steps: `## Enforcing a Small Claims Court Judgment

### Overview
Winning a judgment does not guarantee payment. If the defendant does not pay voluntarily, you must take steps to enforce the judgment.

### Step 1: Certificate of Judgment (Form 20A)
1. Request a Certificate of Judgment from the court clerk
2. This document proves the judgment amount and can be filed in other court locations
3. Cost: $19.00

### Step 2: Examination of Debtor (Form 20H)
1. If you do not know the debtor's financial situation, request an Examination Hearing
2. File a Notice of Examination (Form 20H) — cost: $35.00
3. The debtor must attend court and answer questions under oath about:
   - Employment and income
   - Bank accounts
   - Property owned
   - Other debts
4. If the debtor fails to attend, the court can issue a warrant for arrest (contempt)

### Step 3: Garnishment (Form 20E)
1. Most common enforcement method
2. Allows you to redirect money owed to the debtor (from employer, bank, etc.) to you
3. File an Affidavit for Enforcement Request (Form 20P) and Notice of Garnishment (Form 20E)
4. Cost: $100.00
5. **Wage garnishment**: Up to 20% of the debtor's net wages can be garnished
6. **Bank account garnishment**: Freezes the account and redirects funds to you
7. Garnishment is valid for 6 years and can be renewed

### Step 4: Writ of Seizure and Sale of Personal Property (Form 20C)
1. Directs a bailiff to seize and sell the debtor's personal property
2. Cost: $100.00 plus bailiff fees
3. The bailiff will attend the debtor's address and seize non-exempt property
4. Certain property is exempt (basic household goods, tools of the trade up to $14,405)

### Step 5: Writ of Seizure and Sale of Land (Form 20D)
1. If the debtor owns real property, file a Writ with the sheriff in the county where the land is located
2. Creates a lien on the property; must be paid when the property is sold or refinanced
3. Valid for 6 years, renewable

### Important Notes
- Enforcement costs are added to the judgment amount
- Interest accrues on the judgment at the Courts of Justice Act rate
- The debtor can bring a motion to pay in instalments
- If the debtor has no assets or income, you may need to wait and try again later`,
    },
  },

  superior_court: {
    filing: {
      title: "Filing a Superior Court Action in Ontario",
      steps: `## Filing a Superior Court of Justice Action

### Overview
The Superior Court handles civil claims over $35,000 and matters involving equitable relief (injunctions, specific performance, etc.). Proceedings follow the Rules of Civil Procedure.

### Step-by-Step Guide

1. **Determine the correct court and location**
   - Superior Court if your claim exceeds $35,000 or you need non-monetary relief
   - File where the defendant resides or where the cause of action arose
   - Consult: ontario.ca/page/guide-procedures-superior-court

2. **Prepare the Statement of Claim (Form 14A)**
   - Download from ontariocourtforms.on.ca
   - The Statement of Claim must include:
     - Full names and addresses of all parties
     - A clear statement of the facts relied upon
     - The legal basis for the claim
     - The relief sought (what you are asking the court to order)
   - Be specific: include dates, amounts, and references to any contracts or legislation

3. **Prepare the Information for Court Use (Form 14F)**
   - Required to be filed with the Statement of Claim
   - Classifies the type of proceeding and estimated monetary value

4. **Filing fees**
   - **$229.00** if filing in Toronto
   - **$186.00** if filing outside Toronto
   - **Fee waiver**: If you cannot afford the fee, ask about a fee waiver request

5. **File the documents**
   - File the originals plus copies for each defendant
   - The court will issue the claim with a court file number and seal

6. **Serve the defendant**
   - You must serve within 6 months of filing
   - The Statement of Claim MUST be personally served (Rule 16.01)
   - See the "Service" guide for details

### Important Notes
- Superior Court procedures are more formal and complex than Small Claims Court
- Strongly consider consulting with a lawyer, even if you intend to self-represent
- Pro Bono Ontario offers free 30-minute consultations: (416) 977-7200
- The court has a duty counsel program for unrepresented litigants in some locations`,
    },
    service: {
      title: "Serving Documents in Superior Court",
      steps: `## Serving Documents in Superior Court

### Personal Service (Rule 16.01 — Required for Originating Process)

1. **Statement of Claim must be personally served**
   - Hand the document directly to the individual defendant
   - For a corporation: serve at the registered office, or on a director/officer
   - For a partnership: serve any partner
   - You cannot serve the documents yourself

2. **Who can serve?**
   - Any person who is not a party and is at least 18 years old
   - Professional process servers are recommended for reliability

3. **Alternatives to personal service (Rule 16.03)**
   - If personal service is not possible, bring a motion for:
     - **Substitutional service**: Service by email, social media, or posting
     - **Dispensing with service**: In exceptional circumstances
   - You must show you made reasonable efforts at personal service first

### Service of Other Documents (Rule 16.05)

4. **After the originating process, other documents may be served by:**
   - Mail to the party's lawyer (or the party if unrepresented)
   - Courier
   - Fax (if document is 16 pages or fewer)
   - Email (if the party consents)
   - Document exchange

### Affidavit of Service (Form 16B)

5. **After service, complete the Affidavit of Service**
   - The person who served the documents must swear the affidavit
   - Include: who, what, when, where, and how service was effected
   - File with the court as proof of service

### Timelines
- **Within Ontario**: Defendant has 20 days to file a Statement of Defence
- **Elsewhere in Canada or USA**: 40 days
- **Outside Canada and USA**: 60 days
- **After service by mail**: Add 5 days to the above timelines`,
    },
    hearing: {
      title: "Preparing for a Superior Court Hearing",
      steps: `## Preparing for a Superior Court Hearing

### Pre-Trial Procedures

1. **Motions (Rule 37)**
   - A motion is a request to the court for an order before trial
   - Prepare a Notice of Motion (Form 37A) and supporting Affidavit (Form 4D)
   - Serve and file a factum (written argument) if required
   - Motion materials must be served at least 4 days before the hearing (7 days if cross-examination intended)

2. **Pre-Trial Conference (Rule 50)**
   - Mandatory before trial in most cases
   - Purpose: narrow issues, explore settlement, set trial logistics
   - Prepare a Pre-Trial Conference Brief summarizing:
     - The issues
     - Your position on each issue
     - The evidence you will call
     - Any settlement offers
   - The pre-trial judge cannot be the trial judge

3. **Trial Preparation**
   - Prepare a Trial Record (Rule 48.03) containing all pleadings
   - Organize exhibits in a joint document book if possible
   - Prepare witness summaries (who will say what)
   - Draft opening and closing submissions
   - Review key authorities (cases supporting your position)

### At Trial

4. **Order of proceedings**
   - Opening statements (plaintiff first, then defendant)
   - Plaintiff's evidence (examination-in-chief, cross-examination, re-examination)
   - Defendant's evidence (same order)
   - Closing submissions (defendant first, then plaintiff in Ontario)
   - Judge's decision (may be immediate or reserved)

5. **Tips for self-represented litigants**
   - Address the judge as "Justice [Last Name]" or "Your Honour"
   - Stand when addressing the court
   - Be organized: use a binder with tabs for each document
   - Focus on relevant evidence; the judge will guide you if you stray
   - Be respectful to opposing counsel and witnesses
   - Take notes during the other side's evidence

6. **Evidence rules**
   - Only relevant evidence is admissible
   - You generally cannot read from a document unless it is entered as an exhibit
   - Witnesses testify about what they personally saw or did
   - Expert witnesses require a written report served 90 days before trial`,
    },
    enforcement: {
      title: "Enforcing a Superior Court Judgment",
      steps: `## Enforcing a Superior Court Judgment

### Overview
After obtaining a judgment, you become a "judgment creditor." The other party is the "judgment debtor." Enforcement requires additional steps if the debtor does not pay voluntarily.

### Step 1: Writ of Seizure and Sale (Rule 60.07)
1. **Real property (land)**
   - File the Writ with the sheriff in the county where the debtor's property is located
   - The writ creates a lien; property cannot be sold or refinanced without satisfying the judgment
   - Valid for 6 years, renewable
   - Cost: $55.00

2. **Personal property**
   - Direct the sheriff to attend and seize the debtor's personal property
   - Exempt property cannot be seized (see Execution Act exemptions)

### Step 2: Garnishment (Rule 60.08)
1. File a Notice of Garnishment with the court
2. The garnishee (employer, bank, etc.) must pay the garnished amount to the sheriff
3. Wages: up to 20% of net wages (50% for support orders)
4. Bank accounts: the full balance up to the judgment amount can be garnished
5. Cost: $55.00

### Step 3: Examination in Aid of Execution (Rule 60.18)
1. If you do not know the debtor's assets, bring a motion to examine the debtor
2. The debtor must attend court and answer questions under oath about assets, income, and debts
3. Failure to attend may result in a contempt order and warrant for arrest

### Step 4: Contempt Motion (Rule 60.11)
1. If the debtor disobeys a court order (not just failure to pay a money judgment)
2. Bring a motion for contempt with personal service of the motion materials
3. The court can impose fines or imprisonment for contempt

### Additional Enforcement Options
- **Receiver**: The court can appoint a receiver to take control of the debtor's assets
- **Charging order**: Against the debtor's interest in a partnership or corporation
- **Registration in other provinces**: Use the Reciprocal Enforcement of Judgments Act

### Important Notes
- Interest accrues on judgments at the post-judgment rate (updated quarterly)
- Enforcement costs are recoverable as part of the judgment
- Consider hiring a paralegal or collection agent for enforcement`,
    },
  },

  landlord_tenant: {
    filing: {
      title: "Filing at the Landlord and Tenant Board (LTB)",
      steps: `## Filing an Application at the Landlord and Tenant Board

### Overview
The LTB resolves disputes between landlords and tenants under the Residential Tenancies Act, 2006. It is an administrative tribunal (not a court), designed to be accessible without a lawyer.

### Step-by-Step Guide

1. **Determine the correct application form**
   - **Landlord applications:**
     - L1: Eviction for non-payment of rent
     - L2: Eviction for other reasons (interference, illegal activity, etc.)
     - L3: Eviction after tenant gave notice or agreed to terminate
     - L9: Collect rent arrears only (no eviction)
     - L10: Suite meter/smart meter disputes
   - **Tenant applications:**
     - T1: Rent rebate (landlord did not follow rules about rent increases, deposits, etc.)
     - T2: Tenant rights (maintenance, harassment, privacy, etc.)
     - T5: Bad faith notice to terminate
     - T6: Maintenance and repair issues
   - Download forms from: tribunalsontario.ca/ltb

2. **Complete the application**
   - Include all required details: names, address, dates, amounts
   - Attach supporting documents (lease, photos, correspondence)
   - Calculate any rent arrears to the date of filing

3. **Filing fees**
   - L1 (non-payment of rent): $201.00
   - L2 (other landlord applications): $201.00
   - Tenant applications: $53.00
   - Fee waiver available for financial hardship

4. **File online or by mail**
   - **Online** (preferred): tribunalsontario.ca/ltb/e-file
   - **Mail**: Landlord and Tenant Board, 15 Grosvenor Street, Ground Floor, Toronto, ON M7A 2G6
   - **In person**: LTB regional offices

5. **After filing**
   - The LTB will issue a Notice of Hearing with a hearing date
   - You must serve the application and Notice of Hearing on the other party

### Important Notes for Tenants
- Do NOT withhold rent, even if your landlord is not making repairs; file a T6 instead
- Your landlord cannot lock you out, shut off utilities, or harass you into leaving
- Illegal evictions should be reported to the Rental Housing Enforcement Unit

### Important Notes for Landlords
- You must use the proper LTB forms; you cannot just give a letter
- Self-help evictions are illegal in Ontario
- Only the sheriff can enforce an eviction order`,
    },
    service: {
      title: "Serving Documents for LTB Proceedings",
      steps: `## Serving Documents for Landlord and Tenant Board Proceedings

### Overview
After filing your application, you must serve the other party with a copy of the application and the Notice of Hearing.

### Acceptable Methods of Service

1. **Handing it directly to the person** (personal service)
2. **Leaving it in the mailbox or mail slot** at the rental unit
3. **Sliding it under the door** of the rental unit
4. **Sending it by mail** to the last known address
5. **Sending by courier**
6. **Sending by fax** (if the person has provided a fax number)
7. **Sending by email** (if the person has provided an email address and consented to email service)

### Certificate of Service

1. After serving the documents, complete a **Certificate of Service**
   - Available at tribunalsontario.ca/ltb
   - Record: what was served, when, how, and on whom
2. Bring the completed Certificate of Service to the hearing
3. The adjudicator may ask to see it

### Timelines
- **L1 application**: Serve at least 5 days before the hearing
- **L2 application**: Varies depending on the notice type (check the specific form)
- **Tenant applications**: Serve at least 5 days before the hearing
- **If served by mail**: Add 5 days to the service deadline

### Tips
- Keep proof of service (delivery receipt, screenshot of email sent, etc.)
- If you cannot serve the other party, contact the LTB to discuss options
- Service by text message is generally NOT accepted unless specifically authorized`,
    },
    hearing: {
      title: "Preparing for an LTB Hearing",
      steps: `## Preparing for a Landlord and Tenant Board Hearing

### Before the Hearing

1. **Check your hearing format**
   - Most LTB hearings are by **video conference** (Zoom-based)
   - Some may be in person or by phone
   - The Notice of Hearing will specify the format and provide login details

2. **Organize your evidence**
   - Make copies of all documents you want to rely on
   - Key evidence: lease agreement, rent receipts, photos, repair requests, emails/texts, bank statements
   - Organize in chronological order

3. **Prepare your witnesses**
   - Witnesses can attend in person or by video
   - They should be prepared to describe what they personally saw or experienced

4. **Know your rights**
   - **Tenants**: Review the Residential Tenancies Act, 2006 and LTB Interpretation Guidelines at tribunalsontario.ca
   - **Landlords**: Understand what the LTB can and cannot order

### At the Hearing

5. **Attendance and format**
   - Log in or arrive early
   - Test your video/audio before the hearing
   - Dress appropriately
   - Have all your documents ready

6. **The hearing process**
   - The adjudicator (member) will introduce themselves and explain the process
   - The applicant presents their case first
   - The respondent can ask questions (cross-examine)
   - The respondent presents their case
   - The applicant can ask questions
   - Both sides can make closing statements
   - The adjudicator may ask questions at any time

7. **Tips for the hearing**
   - Address the adjudicator as "Member [Last Name]"
   - Speak clearly and focus on the facts
   - Do not interrupt the other party
   - If you do not understand a question, ask for clarification
   - Take notes during the other party's evidence

8. **Mediation option**
   - The LTB offers mediation before or at the hearing
   - Mediation is voluntary; both parties must agree
   - A mediator helps you reach your own agreement
   - If you reach an agreement, it becomes a binding order

### After the Hearing
- The adjudicator may give an oral decision or reserve it
- Written orders are mailed to both parties
- Orders can be reviewed (within 30 days) or appealed to Divisional Court`,
    },
    enforcement: {
      title: "Enforcing LTB Orders",
      steps: `## Enforcing Landlord and Tenant Board Orders

### For Landlords: Enforcing an Eviction Order

1. **Wait for the termination date**
   - The order will specify the date by which the tenant must move out
   - If the tenant pays all arrears before the order becomes void, the tenancy continues (for L1 orders)

2. **File the order with the Court Enforcement Office (Sheriff)**
   - If the tenant does not leave by the termination date, file the eviction order with the sheriff
   - The sheriff's office will schedule the enforcement
   - Cost: approximately $400-$600 (varies by region)

3. **The sheriff enforces the eviction**
   - The sheriff posts a notice giving the tenant a final deadline (usually 72 hours)
   - If the tenant still does not leave, the sheriff attends with a locksmith to change the locks
   - The landlord must be present or have a representative present

4. **Do NOT attempt self-help eviction**
   - Changing locks, removing belongings, or shutting off utilities is illegal
   - A tenant can apply to the LTB for a remedy and the landlord may be fined

### For Tenants: Enforcing an Order for Money or Repairs

1. **Monetary orders (rent abatement, return of deposit, etc.)**
   - If the landlord does not pay within the time specified, file the order with Small Claims Court
   - The order becomes enforceable as a court judgment
   - Use garnishment, seizure and sale, or other enforcement methods

2. **Repair orders**
   - If the landlord does not comply with a repair order, you can:
     - File a T2 application for breach of the order
     - Contact your municipal property standards department
     - Contact the Rental Housing Enforcement Unit: 1-888-772-9277

3. **Rent reduction orders**
   - If the LTB ordered a rent reduction and the landlord charges the old amount, file a T1

### Important Timelines
- Eviction orders are generally enforceable within 30 days of issuance
- Monetary orders can be filed with the court for up to 1 year after the amount becomes due
- Review requests must be filed within 30 days of the order`,
    },
  },

  family: {
    filing: {
      title: "Filing a Family Court Application in Ontario",
      steps: `## Filing a Family Court Application

### Overview
Family law matters (divorce, custody, child support, spousal support, property division) are heard in either the Ontario Court of Justice (Family Court) or the Superior Court of Justice (Family Court branch). Which court depends on your location and the type of relief sought.

### Step-by-Step Guide

1. **Determine the correct court**
   - **Ontario Court of Justice**: custody, access, child support, spousal support (cannot grant divorce or divide property)
   - **Superior Court of Justice**: all family matters including divorce and property division
   - **Unified Family Court**: handles everything (available in some Ontario locations)

2. **Mandatory Information Program (MIP)**
   - Before filing most family applications, you MUST attend a free Mandatory Information Program
   - Topics covered: court process, impact on children, mediation options
   - Register online or through the court
   - Exception: urgent motions (e.g., protection orders) can be filed without attending MIP first

3. **Complete the Application (Form 8)**
   - Download from ontariocourtforms.on.ca
   - Include: your claims (custody, support amounts, property division, divorce)
   - Be specific about what orders you are asking the court to make

4. **Financial Statement (Form 13 or 13.1)**
   - **Form 13**: For support claims only
   - **Form 13.1**: For claims involving property or support combined with property
   - Must include: income, expenses, assets, debts, and supporting documentation
   - Attach your last 3 years of income tax returns and recent pay stubs
   - **IMPORTANT**: The Financial Statement is sworn under oath; inaccurate information can result in penalties

5. **Filing fees**
   - Application (Form 8): $157.00 (Superior Court) or varies (Ontario Court of Justice)
   - Motion: $127.00
   - Fee waiver available for financial hardship

6. **File the application**
   - File at the court office in the correct jurisdiction
   - The court will assign a court file number

### Important Notes
- **Domestic violence**: If you are in immediate danger, call 911. You can seek an urgent restraining order without the regular filing process.
- **Children's Lawyer**: The Office of the Children's Lawyer may be appointed to represent children's interests
- **Mediation**: Family courts strongly encourage mediation before trial
- **Collaborative family law**: An alternative to court where both parties and their lawyers agree to negotiate`,
    },
    service: {
      title: "Serving Documents in Family Court",
      steps: `## Serving Documents in Family Court

### Service of the Application

1. **Special service required (Rule 6)**
   - The Application (Form 8) and other originating documents must be served by **special service**
   - This means: personal service, or leaving it with an adult at the person's home with a follow-up mailing

2. **Personal service methods**
   - Handing the documents directly to the person
   - A process server or another adult (not a party) can serve on your behalf
   - You CANNOT serve the documents yourself

3. **If you cannot find the other party**
   - Bring a motion for **substitutional service** (service by email, social media, or publication)
   - You must file an affidavit showing what efforts you made to find the person
   - The court may also dispense with service in exceptional cases

### Service of Other Documents

4. **After the application is served, subsequent documents can be served by:**
   - Mail
   - Courier
   - Fax (16 pages or fewer)
   - Email (if the other party has provided an email and consented)
   - Leaving at the other party's lawyer's office

### Affidavit of Service (Form 6B)

5. **Complete and file an Affidavit of Service**
   - Must be sworn by the person who served the documents
   - Include: who, what, when, where, and how

### Timelines
- The other party has **30 days** to file an Answer (Form 10)
- If the other party is outside Canada, the time may be extended
- If no Answer is filed, you may be able to proceed on an uncontested basis

### Important Notes
- Improper service can delay your case significantly
- If the other party has a lawyer, serve the lawyer (not the party directly) for all documents after the application
- In urgent situations (e.g., fear of abduction of children), the court can shorten service timelines`,
    },
    hearing: {
      title: "Preparing for Family Court Hearings",
      steps: `## Preparing for Family Court Hearings

### Types of Family Court Events

1. **Case Conference (Rule 17(7))**
   - First court event after pleadings are exchanged
   - Purpose: identify issues, explore settlement, make procedural orders
   - Prepare a Case Conference Brief (Form 17A or 17B)
   - File and serve at least 6 days before the conference
   - Be prepared to discuss all issues and possible resolutions
   - The judge cannot make final orders at a case conference (with limited exceptions)

2. **Settlement Conference (Rule 17(8))**
   - More focused attempt at resolution
   - Prepare an updated Financial Statement and Settlement Conference Brief
   - The judge may express opinions on the likely outcome to encourage settlement
   - Offers to settle should be considered carefully

3. **Trial Management Conference (Rule 17(9))**
   - Occurs if settlement fails
   - Purpose: plan for trial (witnesses, time estimates, outstanding issues)
   - Prepare a Trial Management Conference Brief

4. **Motions**
   - Requests for temporary orders before trial (temporary custody, support, restraining orders)
   - Prepare a Notice of Motion (Form 14) and supporting Affidavit (Form 14A)
   - Serve and file materials according to the timelines in Rule 14

5. **Trial**
   - Present evidence through witnesses and documents
   - Order of proceedings similar to civil trial
   - Focus on the best interests of the children (if applicable)

### Tips for Self-Represented Parties

6. **At any court event:**
   - Address the judge as "Your Honour" or "Justice [Last Name]"
   - Be on time; courts run on strict schedules
   - Dress appropriately
   - Be respectful and calm, even if the other party is not
   - Focus on facts and the children's best interests
   - Do not speak negatively about the other parent in front of the children or in court

7. **Resources for self-represented parties:**
   - Family Law Information Centres (FLIC) at courthouses
   - Duty Counsel (free lawyers at courthouses who can give brief advice)
   - Luke's Place (support for women experiencing domestic violence): lukesplace.ca
   - Family Law Education for Women (FLEW): onefamilylaw.ca`,
    },
    enforcement: {
      title: "Enforcing Family Court Orders",
      steps: `## Enforcing Family Court Orders

### Enforcing Support Orders

1. **Family Responsibility Office (FRO)**
   - FRO automatically enforces most support orders in Ontario
   - Support orders are filed with FRO unless both parties opt out
   - FRO enforcement tools include:
     - Wage garnishment (deducting from payor's paycheque)
     - Bank account garnishment
     - Suspending driver's licence
     - Suspending passport
     - Reporting to credit bureaus
     - Default hearing (payor must explain non-payment to a judge)
   - Contact FRO: 1-888-815-2757 or familyresponsibilityoffice.gov.on.ca

2. **If FRO is not enforcing effectively**
   - Bring a contempt motion (Rule 31)
   - The payor must be personally served
   - The payor can be fined or imprisoned for willful non-payment
   - The court can also make an order for payment of arrears

### Enforcing Custody and Access Orders

3. **If the other parent is denying access**
   - Document each denial (dates, times, what happened)
   - Try to communicate in writing (text, email) for a record
   - Bring a motion to enforce the order
   - The court can: order make-up time, order the denying parent to pay costs, change the custody arrangement
   - In extreme cases, the court can find the denying parent in contempt

4. **If the other parent has taken the children**
   - If there is a custody order and the other parent is withholding the children, contact police
   - Police can enforce custody orders (but may require a certified copy)
   - If the children are at risk of being taken out of the country, seek an urgent restraining order and notify the Canadian Border Services Agency

### Enforcing Property Orders

5. **If the other party does not comply with a property order**
   - Bring a contempt motion
   - Seek a writ of seizure and sale through the sheriff
   - Register any monetary judgment as a lien against the other party's property

### Variation (Changing) Orders

6. **If circumstances have changed**
   - You can bring a motion to vary (change) a support or custody order
   - You must show a "material change in circumstances" since the last order
   - File a Motion to Change (Form 15) with updated Financial Statement

### Important Contacts
- **Family Responsibility Office**: 1-888-815-2757
- **Office of the Children's Lawyer**: (416) 314-8000
- **Assaulted Women's Helpline**: 1-866-863-0511
- **Family Law Information Centre**: Available at most courthouses`,
    },
  },
};

// ── Plugin Registration ─────────────────────────────────────────────────────

const plugin = {
  id: "larry-a2j",
  name: "Larry Access to Justice Tools",
  description: "Plain language legal explanations, self-representation guides, legal aid screening, clinic directory, and legal term translation",
  configSchema: {
    type: "object" as const,
    additionalProperties: false,
    properties: {},
  },

  register(api: OpenClawPluginApi) {
    const logger = api.logger;

    logger.info("Larry A2J extension loading...");

    // ── Tool 1: explain_plain_language ─────────────────────────────────────

    api.registerTool({
      name: "explain_plain_language",
      description:
        "Rewrite legal text in plain language at a specified reading level. Returns a prompt for the LLM to produce a clear, accessible explanation of the legal text, suitable for a person without legal training. Use this when a client sends a legal document, clause, or notice they do not understand.",
      parameters: {
        type: "object",
        properties: {
          legal_text: {
            type: "string",
            description: "The legal text to be rewritten in plain language (paste the exact text from the document, clause, or notice)",
          },
          reading_level: {
            type: "string",
            description: "Target reading level for the plain language version",
            enum: ["grade_6", "grade_8", "grade_10"],
          },
        },
        required: ["legal_text"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const readingLevel: ReadingLevel = args.reading_level || "grade_8";

        const levelGuidance: Record<ReadingLevel, string> = {
          grade_6:
            "Write for a Grade 6 reading level. Use only simple, everyday words. Sentences should be short (10-15 words maximum). Define every legal term the first time it appears using a simple phrase in parentheses. Use concrete examples instead of abstract language. Avoid all jargon. Write as if explaining to a 12-year-old.",
          grade_8:
            "Write for a Grade 8 reading level. Use clear, straightforward language with moderate complexity. Keep sentences under 20 words where possible. Provide brief definitions in parentheses for any legal terms that must be used. Use clear paragraph structure with one idea per paragraph. Write as if explaining to a high school student.",
          grade_10:
            "Write for a Grade 10 reading level. Maintain near-original complexity but use plain English throughout. Legal terms can be kept but must be followed by a clear explanation. Sentence structure can be more complex but should still be readable. Write as if explaining to an intelligent adult who has no legal training.",
        };

        const prompt = `**Plain Language Rewriting Task**

Please rewrite the following legal text in plain language at the **${readingLevel.replace("_", " ")}** reading level.

**Reading Level Guidance:**
${levelGuidance[readingLevel]}

**General Rules:**
- Use **active voice** (say "the landlord must give you notice" not "notice must be given by the landlord")
- Use **short paragraphs** (3-4 sentences maximum)
- Use **bullet points** for any lists or multiple items
- **Bold** key terms and important deadlines or amounts
- Do not add information that is not in the original text
- Do not provide legal advice; only explain what the text says
- Preserve all specific dates, amounts, and deadlines from the original

**Original Legal Text:**

---
${args.legal_text}
---

**Your Response Must Include:**

1. **Plain Language Version** — the full rewritten text following the rules above

2. **What This Means For You** — a brief summary (3-5 bullet points) of the most important things the reader needs to know or do based on this text. Use phrases like:
   - "You need to..."
   - "You have until [date] to..."
   - "This means that..."
   - "If you do not [action], then [consequence]"

3. **Key Terms** — a short glossary of any legal terms that appear in the text, with simple definitions`;

        return {
          content: [{ type: "text", text: prompt }],
        };
      },
    });

    // ── Tool 2: guide_self_rep ────────────────────────────────────────────

    api.registerTool({
      name: "guide_self_rep",
      description:
        "Provide a step-by-step self-representation guide for a specific court type and proceeding stage in Ontario. Returns detailed instructions for self-represented litigants covering forms, fees, procedures, and practical tips. Use when a client needs to navigate court proceedings without a lawyer.",
      parameters: {
        type: "object",
        properties: {
          court_type: {
            type: "string",
            description: "The type of court or tribunal",
            enum: ["small_claims", "superior_court", "landlord_tenant", "family"],
          },
          stage: {
            type: "string",
            description: "The stage of the proceeding",
            enum: ["filing", "service", "hearing", "enforcement"],
          },
        },
        required: ["court_type", "stage"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const courtType = args.court_type as CourtType;
        const stage = args.stage as ProceedingStage;

        const courtGuides = SELF_REP_GUIDES[courtType];
        if (!courtGuides) {
          return {
            content: [
              {
                type: "text",
                text: `Unknown court type: ${courtType}. Available court types: small_claims, superior_court, landlord_tenant, family.`,
              },
            ],
          };
        }

        const guide = courtGuides[stage];
        if (!guide) {
          return {
            content: [
              {
                type: "text",
                text: `Unknown stage: ${stage}. Available stages: filing, service, hearing, enforcement.`,
              },
            ],
          };
        }

        const courtLabels: Record<CourtType, string> = {
          small_claims: "Small Claims Court",
          superior_court: "Superior Court of Justice",
          landlord_tenant: "Landlord and Tenant Board",
          family: "Family Court",
        };

        let response = `# ${guide.title}\n\n`;
        response += `**Court/Tribunal:** ${courtLabels[courtType]}\n`;
        response += `**Stage:** ${stage.charAt(0).toUpperCase() + stage.slice(1)}\n\n`;
        response += guide.steps;
        response += `\n\n---\n\n`;
        response += `**Disclaimer:** This guide is for informational purposes only and does not constitute legal advice. Laws and procedures may change. For advice specific to your situation, consult a licensed lawyer or paralegal. Free legal help may be available through Legal Aid Ontario (1-800-668-8258) or Pro Bono Ontario (416-977-7200).`;

        return {
          content: [{ type: "text", text: response }],
        };
      },
    });

    // ── Tool 3: check_legal_aid ───────────────────────────────────────────

    api.registerTool({
      name: "check_legal_aid",
      description:
        "Screen a person's eligibility for Legal Aid Ontario (LAO) based on income and household size. Returns an assessment of likely eligibility, contact information, and nearest legal clinic if location is provided. Use when a client asks about legal aid or cannot afford a lawyer.",
      parameters: {
        type: "object",
        properties: {
          gross_annual_income: {
            type: "number",
            description: "The person's gross (before tax) annual household income in Canadian dollars",
          },
          household_size: {
            type: "number",
            description: "Number of people in the household (including the applicant)",
          },
          legal_issue: {
            type: "string",
            description: "The type of legal issue (helps determine priority level)",
            enum: ["criminal", "family", "immigration", "housing"],
          },
          assets: {
            type: "number",
            description: "Total value of liquid assets (savings, investments) excluding primary home and one vehicle",
          },
          location: {
            type: "string",
            description: "City or region in Ontario (used to find nearest legal clinic)",
          },
        },
        required: ["gross_annual_income", "household_size"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const income = args.gross_annual_income as number;
        const householdSize = args.household_size as number;
        const legalIssue = args.legal_issue as string | undefined;
        const assets = args.assets as number | undefined;
        const location = args.location as string | undefined;

        // Find the income threshold
        let threshold: number;
        if (householdSize <= 5) {
          const entry = LAO_INCOME_THRESHOLDS.find((t) => t.household_size === householdSize);
          threshold = entry ? entry.gross_annual_income : LAO_INCOME_THRESHOLDS[0].gross_annual_income;
        } else {
          // Extrapolate for households larger than 5
          const base = LAO_INCOME_THRESHOLDS[4].gross_annual_income; // size 5 threshold
          threshold = base + (householdSize - 5) * 2500;
        }

        // Determine eligibility level
        let eligibility: string;
        let eligibilityDetail: string;
        const ratio = income / threshold;

        if (ratio <= 1.0) {
          eligibility = "LIKELY ELIGIBLE";
          eligibilityDetail = `Your reported income ($${income.toLocaleString()}) is at or below the LAO financial guideline of $${threshold.toLocaleString()} for a household of ${householdSize}. You are likely financially eligible for legal aid.`;
        } else if (ratio <= 1.1) {
          eligibility = "POSSIBLY ELIGIBLE";
          eligibilityDetail = `Your reported income ($${income.toLocaleString()}) is within 10% above the LAO financial guideline of $${threshold.toLocaleString()} for a household of ${householdSize}. LAO may still approve your application depending on other factors such as the nature of your case, your expenses, and your assets.`;
        } else {
          eligibility = "LIKELY INELIGIBLE";
          eligibilityDetail = `Your reported income ($${income.toLocaleString()}) exceeds the LAO financial guideline of $${threshold.toLocaleString()} for a household of ${householdSize}. You are likely not financially eligible for a legal aid certificate. However, you may still qualify for other free or low-cost legal services.`;
        }

        let response = `## Legal Aid Ontario — Financial Eligibility Screening\n\n`;
        response += `**Result: ${eligibility}**\n\n`;
        response += `${eligibilityDetail}\n\n`;

        // Asset note
        if (assets !== undefined) {
          if (assets > 5000) {
            response += `**Assets note:** Your reported liquid assets ($${assets.toLocaleString()}) may affect eligibility. LAO considers assets beyond a basic exemption.\n\n`;
          } else {
            response += `**Assets note:** Your reported liquid assets ($${assets.toLocaleString()}) are within typical exemption levels.\n\n`;
          }
        }

        // Legal issue priority
        if (legalIssue) {
          const priorities: Record<string, string> = {
            criminal:
              "Criminal matters are LAO's highest priority, especially for offences carrying potential imprisonment. If you face criminal charges and meet the financial threshold, you will very likely receive a legal aid certificate.",
            family:
              "Family law matters are a priority for LAO, especially those involving custody of children, domestic violence, or child protection (CAS) proceedings. LAO provides certificates for many family matters.",
            immigration:
              "Immigration and refugee matters are covered by LAO, particularly refugee claims and detention reviews. Immigration appeals and humanitarian applications may also qualify.",
            housing:
              "Housing matters (eviction defence) are typically handled by community legal clinics funded by LAO, rather than through legal aid certificates. A clinic may be able to represent you at the LTB.",
          };
          response += `**Legal issue (${legalIssue}):** ${priorities[legalIssue] || "Contact LAO to discuss whether your specific issue qualifies for coverage."}\n\n`;
        }

        // Important caveats
        response += `### Important Notes\n\n`;
        response += `- This is a **preliminary screening only**. LAO has additional eligibility criteria including case merit, assets, and debt that are not captured here.\n`;
        response += `- LAO considers your **net income** after deductions, so your actual eligibility may differ from this estimate.\n`;
        response += `- If you are denied a certificate, you can **appeal** the decision.\n`;
        response += `- Even if you do not qualify for a certificate, you may be eligible for **duty counsel** (free lawyer at court) or a **community legal clinic**.\n\n`;

        // Contact info
        response += `### Contact Legal Aid Ontario\n\n`;
        response += `- **Phone:** 1-800-668-8258 (toll-free)\n`;
        response += `- **Website:** [legalaid.on.ca](https://www.legalaid.on.ca)\n`;
        response += `- **Online application:** Available at legalaid.on.ca\n`;
        response += `- **Hours:** Monday-Friday, 8:00am-5:00pm\n\n`;

        // Find nearest clinic if location provided
        if (location) {
          const locationLower = location.toLowerCase();
          const nearbyClinic = ONTARIO_LEGAL_CLINICS.find(
            (c) =>
              c.city.toLowerCase().includes(locationLower) ||
              c.region.toLowerCase().includes(locationLower)
          );

          if (nearbyClinic) {
            response += `### Nearest Legal Clinic\n\n`;
            response += `**${nearbyClinic.name}**\n`;
            response += `- Address: ${nearbyClinic.address}\n`;
            response += `- Phone: ${nearbyClinic.phone}\n`;
            response += `- Website: ${nearbyClinic.website}\n`;
            response += `- Specialties: ${nearbyClinic.specialties.join(", ")}\n`;
            response += `- Intake: ${nearbyClinic.intake_process}\n`;
            response += `- Hours: ${nearbyClinic.hours}\n`;
          } else {
            response += `### Province-Wide Resources\n\n`;
            response += `No clinic found specifically for "${location}". Contact these province-wide services:\n\n`;
            response += `- **Legal Aid Ontario**: 1-800-668-8258\n`;
            response += `- **Pro Bono Ontario**: (416) 977-7200 — free legal advice clinics across Ontario\n`;
          }
        }

        // Alternative resources
        response += `\n### Other Free or Low-Cost Legal Resources\n\n`;
        response += `- **Pro Bono Ontario**: (416) 977-7200 — free 30-minute legal consultations\n`;
        response += `- **Community Legal Education Ontario (CLEO)**: cleo.on.ca — free legal information\n`;
        response += `- **JusticeNet**: justicenet.ca — reduced-fee lawyers for moderate-income people\n`;
        response += `- **Law Society Referral Service**: lsrs.info — free 30-minute consultation with a lawyer\n`;

        return {
          content: [{ type: "text", text: response }],
        };
      },
    });

    // ── Tool 4: find_legal_clinic ─────────────────────────────────────────

    api.registerTool({
      name: "find_legal_clinic",
      description:
        "Search the Ontario community legal clinic directory by city, region, or issue type. Returns matching clinics with full contact information, specialties, intake process, and hours. Use when a client needs free legal help in a specific area or for a specific issue.",
      parameters: {
        type: "object",
        properties: {
          city: {
            type: "string",
            description: "City name to search for (e.g., 'Toronto', 'Ottawa', 'Hamilton')",
          },
          region: {
            type: "string",
            description: "Region name to search for (e.g., 'Durham', 'Niagara', 'Waterloo')",
          },
          issue_type: {
            type: "string",
            description: "Type of legal issue to filter by",
            enum: [
              "housing",
              "employment",
              "immigration",
              "family",
              "criminal",
              "tenant",
              "disability",
              "social_assistance",
            ],
          },
        },
        required: [],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const city = args.city as string | undefined;
        const region = args.region as string | undefined;
        const issueType = args.issue_type as string | undefined;

        let results: LegalClinic[] = [...ONTARIO_LEGAL_CLINICS];

        // Filter by city
        if (city) {
          const cityLower = city.toLowerCase();
          results = results.filter(
            (c) =>
              c.city.toLowerCase().includes(cityLower) ||
              c.city.toLowerCase() === "province-wide"
          );
        }

        // Filter by region
        if (region) {
          const regionLower = region.toLowerCase();
          results = results.filter(
            (c) =>
              c.region.toLowerCase().includes(regionLower) ||
              c.region.toLowerCase() === "ontario"
          );
        }

        // Filter by issue type
        if (issueType) {
          const issueLower = issueType.toLowerCase().replace("_", " ");
          // Also check common aliases
          const aliases: Record<string, string[]> = {
            housing: ["housing", "tenant", "landlord", "rent", "eviction", "tenant rights"],
            employment: ["employment", "workers' rights", "workplace", "wrongful dismissal"],
            immigration: ["immigration", "refugee"],
            family: ["family", "custody", "child", "divorce"],
            criminal: ["criminal", "criminal law"],
            tenant: ["tenant", "housing", "tenant rights", "landlord", "rent"],
            disability: ["disability", "WSIB", "workplace injury"],
            social_assistance: ["social assistance", "OW", "ODSP", "welfare"],
          };

          const searchTerms = aliases[issueLower] || [issueLower];

          results = results.filter((c) =>
            c.specialties.some((s) =>
              searchTerms.some(
                (term) =>
                  s.toLowerCase().includes(term) || term.includes(s.toLowerCase())
              )
            ) || c.region.toLowerCase() === "ontario" // Always include province-wide
          );
        }

        // If no results found, return province-wide clinics
        if (results.length === 0) {
          results = ONTARIO_LEGAL_CLINICS.filter(
            (c) => c.city.toLowerCase() === "province-wide"
          );
        }

        // Remove duplicates
        const seen = new Set<string>();
        results = results.filter((c) => {
          if (seen.has(c.name)) return false;
          seen.add(c.name);
          return true;
        });

        // Format response
        let response = `## Ontario Legal Clinic Search Results\n\n`;

        if (city || region || issueType) {
          const filters: string[] = [];
          if (city) filters.push(`City: ${city}`);
          if (region) filters.push(`Region: ${region}`);
          if (issueType) filters.push(`Issue: ${issueType.replace("_", " ")}`);
          response += `**Search filters:** ${filters.join(" | ")}\n`;
        }

        response += `**Found ${results.length} clinic(s)**\n\n`;

        for (const clinic of results) {
          response += `### ${clinic.name}\n`;
          response += `- **City:** ${clinic.city}\n`;
          response += `- **Region:** ${clinic.region}\n`;
          response += `- **Address:** ${clinic.address}\n`;
          response += `- **Phone:** ${clinic.phone}\n`;
          response += `- **Website:** ${clinic.website}\n`;
          response += `- **Specialties:** ${clinic.specialties.join(", ")}\n`;
          response += `- **Intake:** ${clinic.intake_process}\n`;
          response += `- **Hours:** ${clinic.hours}\n\n`;
        }

        if (!city && !region && !issueType) {
          response += `---\n\n*Showing all ${results.length} clinics. Use the city, region, or issue_type parameters to narrow your search.*\n`;
        }

        return {
          content: [{ type: "text", text: response }],
        };
      },
    });

    // ── Tool 5: translate_legal_term ──────────────────────────────────────

    api.registerTool({
      name: "translate_legal_term",
      description:
        "Translate a legal term between English and French with definitions and usage examples. Searches a dictionary of ~100 common legal terms used in Ontario/Canadian law. Use when a client needs to understand a legal term in both official languages, or when preparing bilingual legal documents.",
      parameters: {
        type: "object",
        properties: {
          term: {
            type: "string",
            description: "The legal term to translate (can be in English or French)",
          },
          direction: {
            type: "string",
            description: "Translation direction: en_to_fr (English to French) or fr_to_en (French to English)",
            enum: ["en_to_fr", "fr_to_en"],
          },
        },
        required: ["term"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const searchTerm = (args.term as string).toLowerCase().trim();
        const direction = (args.direction as string) || "en_to_fr";

        // Exact match first
        let match = LEGAL_TERMS.find(
          (t) =>
            t.term_en.toLowerCase() === searchTerm ||
            t.term_fr.toLowerCase() === searchTerm
        );

        // Partial match if no exact match
        if (!match) {
          match = LEGAL_TERMS.find(
            (t) =>
              t.term_en.toLowerCase().includes(searchTerm) ||
              t.term_fr.toLowerCase().includes(searchTerm) ||
              searchTerm.includes(t.term_en.toLowerCase()) ||
              searchTerm.includes(t.term_fr.toLowerCase())
          );
        }

        if (match) {
          let response = `## Legal Term Translation\n\n`;
          response += `| | English | French |\n`;
          response += `|---|---|---|\n`;
          response += `| **Term** | ${match.term_en} | ${match.term_fr} |\n\n`;
          response += `### English Definition\n${match.definition_en}\n\n`;
          response += `### French Definition\n${match.definition_fr}\n\n`;
          response += `### Usage Example\n${match.usage_example}\n`;

          // Check for related terms
          const relatedTerms = LEGAL_TERMS.filter(
            (t) =>
              t !== match &&
              (t.definition_en.toLowerCase().includes(match!.term_en.toLowerCase()) ||
                match!.definition_en.toLowerCase().includes(t.term_en.toLowerCase()))
          ).slice(0, 5);

          if (relatedTerms.length > 0) {
            response += `\n### Related Terms\n`;
            for (const related of relatedTerms) {
              response += `- **${related.term_en}** / *${related.term_fr}*\n`;
            }
          }

          return {
            content: [{ type: "text", text: response }],
          };
        }

        // No match found — return a prompt for the LLM to provide the translation
        const directionLabel =
          direction === "fr_to_en"
            ? "French to English"
            : "English to French";

        const prompt = `The term "${args.term}" was not found in the built-in legal dictionary.

Please provide a legal translation with the following structure:

**Term:** "${args.term}"
**Direction:** ${directionLabel}

1. **Translation**: Provide the legal term in the target language
2. **English Definition**: A clear, 1-2 sentence definition in the Canadian/Ontario legal context
3. **French Definition**: The same definition in French
4. **Usage Example**: A sample sentence showing how the term is used in a Canadian legal proceeding
5. **Notes**: Any important distinctions between the common and legal meanings, or between Canadian and other jurisdictions' usage

**Important**: Use Canadian legal terminology. Quebec civil law terms may differ from Ontario common law terms — note any differences if relevant.`;

        return {
          content: [{ type: "text", text: prompt }],
        };
      },
    });

    logger.info("Larry A2J extension loaded — 5 tools registered");
  },
};

export default plugin;
