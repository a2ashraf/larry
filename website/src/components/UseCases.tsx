import Image from "next/image";

const lawyerCases = [
  {
    badge: "Research",
    title: "Case Law Research & Memos",
    description:
      "IRAC-format research memos with verified CanLII citations, precedent chains, and cross-jurisdictional comparison. Full ratio decidendi and headnote extraction.",
    example: '"Draft a research memo on the current state of the law re: strip searches incident to arrest."',
  },
  {
    badge: "Criminal Defence",
    title: "Charter Motions & Exclusion",
    description:
      "Full s.24(2) Grant analysis, three-factor test application, and case law on exclusion of evidence. Identify the strongest arguments for both sides.",
    example: '"Build a Charter s.8 argument for excluding evidence from an unlawful vehicle search."',
  },
  {
    badge: "Drafting",
    title: "Documents & Court Forms",
    description:
      "Generate affidavits, motion records, factums, and fill Ontario court forms (4A, 7A, 14A, 14F, 18A, 18B). Export to .docx with proper legal formatting.",
    example: '"Draft a factum for a s.11(b) delay application — trial is 22 months from charge."',
  },
  {
    badge: "Civil",
    title: "Limitation Periods & Deadlines",
    description:
      "Limitations Act 2002 analysis, RCP deadline calculations, deemed service dates, and filing checklists. Larry monitors every active matter for approaching deadlines.",
    example: '"My client discovered the defect on January 15 — when does the limitation period expire?"',
  },
  {
    badge: "Family",
    title: "Family Law & Support",
    description:
      "Family Law Act property division, spousal and child support under the Guidelines, custody and access case law, and Family Law Rules procedural requirements.",
    example: '"What factors does the court consider when imputing income under the Spousal Support Guidelines?"',
  },
  {
    badge: "Review",
    title: "Document Review & Analysis",
    description:
      "PDF extraction, clause scanning, privilege log generation, and contract analysis. Upload a document and Larry identifies key terms, obligations, and risk areas.",
    example: '"Review this settlement agreement and flag any clauses that could expose my client to additional liability."',
  },
];

const publicCases = [
  {
    badge: "Traffic Stop",
    title: "Pulled Over? Know Your Rights",
    description:
      "What you have to share with police, what you don't, and what to say (and not say). Larry walks you through Highway Traffic Act basics and Charter rights in plain English.",
    example: '"I just got pulled over. Do I have to tell the officer where I\'m going?"',
  },
  {
    badge: "Tickets",
    title: "Fight a Ticket or Pay It?",
    description:
      "Larry explains your options for traffic and provincial offence tickets — early resolution, trial requests, demerit points, and what to expect at court.",
    example: '"I got a $325 speeding ticket. Should I fight it or just pay? What happens to my insurance?"',
  },
  {
    badge: "Arrest & Detention",
    title: "Arrested or Detained",
    description:
      "What police can and can\u2019t do, your right to silence, your right to counsel, and what happens next. Larry helps you understand the process before you talk.",
    example: '"The police want to question me. Do I have to answer? Can I call a lawyer?"',
  },
  {
    badge: "Family",
    title: "Separation & Family Issues",
    description:
      "Plain-language overviews of separation, custody, support, and property division under Ontario\u2019s Family Law Act — so you know what to ask a lawyer about.",
    example: '"My partner and I are separating. What am I entitled to after 12 years together?"',
  },
  {
    badge: "Tenant",
    title: "Landlord & Tenant Disputes",
    description:
      "Residential Tenancies Act basics — rent increases, repairs, eviction notices, and the LTB process. Find out where you stand before things escalate.",
    example: '"My landlord gave me an N12 to move in their family. Is this legal? What do I do?"',
  },
  {
    badge: "Small Claims",
    title: "Small Claims & Disputes",
    description:
      "Whether someone owes you money or you\u2019re being sued, Larry explains how Small Claims Court works in Ontario and what your options are.",
    example: '"A contractor took $5,000 and never finished the job. Can I sue in small claims?"',
  },
];

const officerCases = [
  {
    badge: "Patrol",
    title: "Roadside Stops & Vehicle Searches",
    description:
      "Instant guidance on authority to stop (HTA), search powers (CDSA s.11, CC s.487), and Charter obligations. Larry walks through the legal basis before you act.",
    example: '"Do I have grounds to search the trunk after finding a joint in the ashtray?"',
  },
  {
    badge: "Use of Force",
    title: "Use of Force & SIU Triggers",
    description:
      "Sections 25-27 reasonableness analysis, SIU notification requirements, OIPRD obligations, and documentation standards for force reports.",
    example: '"Suspect was Tasered twice during arrest — does this trigger SIU?"',
  },
  {
    badge: "Investigations",
    title: "Search & Seizure Authority",
    description:
      "Production orders (s.487.014-487.019), general warrants, telewarrants, and consent searches. Larry checks thresholds and flags potential Charter exposure.",
    example: '"What do I need for a production order on bank records for this fraud file?"',
  },
];

export default function UseCases() {
  return (
    <section id="use-cases" className="py-20 sm:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          <p className="text-sm font-semibold tracking-widest text-indigo-600 uppercase">
            Use Cases
          </p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            Legal help for every kind of question
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            From a quick traffic ticket question to a full research memo for a Charter motion — Larry meets you where you are.
          </p>
        </div>

        {/* Lawyer use cases */}
        <div className="mt-12">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-slate-900">For Lawyers & Law Firms</h3>
            <span className="text-sm text-slate-400">— Practice-ready analysis with full citations</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {lawyerCases.map((uc) => (
              <div key={uc.title} className="card-hover p-6 rounded-2xl border border-indigo-100 bg-white">
                <span className="inline-block px-3 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 rounded-full">
                  {uc.badge}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{uc.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{uc.description}</p>
                <p className="mt-4 text-sm italic text-slate-400 border-l-2 border-indigo-200 pl-3">{uc.example}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="mt-16 mb-12 flex items-center gap-4">
          <div className="flex-1 h-px bg-slate-200" />
          <span className="text-sm font-medium text-slate-400">And for everyone else</span>
          <div className="flex-1 h-px bg-slate-200" />
        </div>

        {/* Public use cases */}
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-slate-900">For the Public</h3>
            <span className="text-sm text-slate-400">— Plain-English answers to everyday legal questions</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {publicCases.map((uc) => (
              <div key={uc.title} className="card-hover p-6 rounded-2xl border border-emerald-100 bg-white">
                <span className="inline-block px-3 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-full">
                  {uc.badge}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{uc.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{uc.description}</p>
                <p className="mt-4 text-sm italic text-slate-400 border-l-2 border-emerald-200 pl-3">{uc.example}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="mt-16 mb-12 flex items-center gap-4">
          <div className="flex-1 h-px bg-slate-200" />
          <span className="text-sm font-medium text-slate-400">Also built for</span>
          <div className="flex-1 h-px bg-slate-200" />
        </div>

        {/* Officer use cases */}
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-slate-900">For Law Enforcement</h3>
            <span className="text-sm text-slate-400">— Operational guidance with legal backing</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {officerCases.map((uc) => (
              <div key={uc.title} className="card-hover p-6 rounded-2xl border border-slate-200 bg-white">
                <span className="inline-block px-3 py-1 text-xs font-semibold text-blue-700 bg-blue-50 rounded-full">
                  {uc.badge}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{uc.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{uc.description}</p>
                <p className="mt-4 text-sm italic text-slate-400 border-l-2 border-blue-200 pl-3">{uc.example}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
