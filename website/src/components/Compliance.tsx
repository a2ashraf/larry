import Image from "next/image";

const safeguards = [
  {
    title: "Verified Citations Only",
    description:
      "Every case reference is verified against CanLII and A2AJ databases before being cited. Larry never hallucinate citations. Confidence indicators show reliability: Confirmed, Analogous, or Uncertain.",
  },
  {
    title: "Solicitor-Client Privilege Protected",
    description:
      "Your queries and research are not used to train AI models. No conversation data is shared with third parties. Session data can be configured for automatic deletion after your chosen retention period.",
  },
  {
    title: "Clear Legal Disclaimer",
    description:
      "Every session begins with a clear disclaimer: Larry provides legal research assistance — not legal advice. All output is for review by a licensed practitioner before use with clients.",
  },
  {
    title: "No Personal Data Retention",
    description:
      "Compliant with PIPEDA and Ontario privacy legislation — no client information is stored beyond the active session. No query logs, no client profiles, no case details retained.",
  },
];

const frameworks = [
  "Law Society of Ontario — Practice Compliance",
  "PIPEDA — Personal Information Protection",
  "Ontario Trustworthy AI Framework",
  "MFIPPA / FIPPA Compliance",
];

export default function Compliance() {
  return (
    <section id="compliance" className="py-20 sm:py-28 bg-gradient-to-b from-white to-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-start">
          {/* Left — frameworks */}
          <div>
            <p className="text-sm font-semibold tracking-widest text-indigo-600 uppercase">
              Trust & Compliance
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Built for the standards you&apos;re held to
            </h2>
            <p className="mt-4 text-lg text-slate-600">
              Larry is designed to meet the ethical and professional obligations
              of Canadian legal practitioners — from citation accuracy to client
              confidentiality.
            </p>

            <div className="mt-10 space-y-4">
              {frameworks.map((fw) => (
                <div
                  key={fw}
                  className="flex items-center gap-3 p-4 rounded-xl bg-indigo-50/50 border border-indigo-100"
                >
                  <svg
                    className="w-5 h-5 text-indigo-600 flex-shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                  </svg>
                  <span className="text-sm font-medium text-slate-800">{fw}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right — safeguards */}
          <div className="space-y-6">
            <div className="rounded-2xl overflow-hidden mb-6">
              <Image
                src="/images/generated/compliance-shield.png"
                alt="AI trust and compliance shield"
                width={600}
                height={338}
                className="w-full h-auto"
              />
            </div>
            {safeguards.map((sg) => (
              <div
                key={sg.title}
                className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm"
              >
                <h3 className="text-base font-semibold text-slate-900">{sg.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {sg.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
