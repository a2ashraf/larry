import Image from "next/image";

const legalProfession = [
  {
    name: "Criminal Defence",
    description: "Charter motions, bail hearings, case preparation, evidence exclusion arguments, and sentencing research.",
  },
  {
    name: "Civil Litigation",
    description: "Research memos, motion records, factums, limitation periods, and RCP deadline calculations.",
  },
  {
    name: "Family Law",
    description: "Support guidelines, property division, custody case law, and Family Law Rules compliance.",
  },
  {
    name: "Solo & Small Firms",
    description: "A research associate on demand — no overhead, no hiring, no training. Pay only for what you use.",
  },
  {
    name: "Crown Attorneys",
    description: "Prosecution research, sentencing precedents, evidentiary threshold analysis, and brief preparation.",
  },
  {
    name: "Legal Aid & Duty Counsel",
    description: "Quick case law lookups, client-facing summaries, and same-day research for high-volume dockets.",
  },
  {
    name: "In-House Counsel",
    description: "Regulatory research, contract review, compliance checks, and cross-jurisdictional statute comparison.",
  },
  {
    name: "Law Students & Articling",
    description: "Learn research methodology with verified citations. Build memos faster while developing practice skills.",
  },
];

const policeServices = [
  {
    name: "Ontario Provincial Police",
    slogan: "Safe Communities, A Secure Ontario",
    image: "/images/generated/trust-opp.png",
  },
  {
    name: "Royal Canadian Mounted Police",
    slogan: "Maintiens le droit",
    image: "/images/generated/trust-rcmp.png",
  },
  {
    name: "Toronto Police Service",
    slogan: "To Serve and Protect",
    image: "/images/generated/trust-tps.png",
  },
  {
    name: "Canadian Law Enforcement",
    slogan: "Justice. Integrity. Service.",
    image: "/images/generated/trust-canada-law.png",
  },
];

export default function TrustedBy() {
  return (
    <section className="py-16 sm:py-20 bg-slate-950 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <p className="text-sm font-semibold tracking-widest text-indigo-400 uppercase">
            Designed For
          </p>
          <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Built for everyone who needs legal answers
          </h2>
          <p className="mt-3 text-base text-slate-400 max-w-2xl mx-auto">
            Whether you&apos;re a solo practitioner, a busy law firm, or just someone trying to understand a ticket — Larry delivers verified answers instantly.
          </p>
        </div>

        {/* Legal profession */}
        <div className="mb-14">
          <p className="text-xs font-semibold tracking-widest text-indigo-400 uppercase mb-6 text-center">Legal Profession</p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {legalProfession.map((lp) => (
              <div
                key={lp.name}
                className="card-hover flex flex-col items-center text-center p-6 rounded-2xl bg-slate-900/50 border border-slate-800"
              >
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-indigo-900/30 border border-indigo-700/30 mb-4 flex items-center justify-center">
                  <svg className="w-10 h-10 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <h3 className="text-sm sm:text-base font-semibold text-white leading-tight">
                  {lp.name}
                </h3>
                <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                  {lp.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-4 mb-10">
          <div className="flex-1 h-px bg-slate-800" />
          <span className="text-xs font-medium text-slate-600">Also serving</span>
          <div className="flex-1 h-px bg-slate-800" />
        </div>

        {/* Police services */}
        <div>
          <p className="text-xs font-semibold tracking-widest text-blue-500 uppercase mb-6 text-center">Law Enforcement</p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {policeServices.map((svc) => (
              <div
                key={svc.name}
                className="card-hover flex flex-col items-center text-center p-6 rounded-2xl bg-slate-900/50 border border-slate-800"
              >
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden bg-slate-800 mb-4 flex items-center justify-center">
                  <Image
                    src={svc.image}
                    alt={svc.name}
                    width={96}
                    height={96}
                    className="w-full h-full object-cover"
                  />
                </div>
                <h3 className="text-sm sm:text-base font-semibold text-white leading-tight">
                  {svc.name}
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm italic text-blue-300/60">
                  &ldquo;{svc.slogan}&rdquo;
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Slogans */}
        <div className="mt-14 flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10">
          {[
            "Research Smarter. Bill More.",
            "Your AI Associate — On Call 24/7.",
            "Verified Citations. Every Time.",
          ].map((slogan) => (
            <div key={slogan} className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
              <span className="text-sm font-medium text-slate-300">{slogan}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
