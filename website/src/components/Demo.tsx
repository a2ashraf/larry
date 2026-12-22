import Image from "next/image";

export default function Demo() {
  return (
    <section className="py-16 sm:py-24 bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <p className="text-sm font-semibold tracking-widest text-indigo-600 uppercase">
            See Larry in Action
          </p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            A real legal question. A full answer in seconds.
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Here&apos;s a family law question — the kind a lawyer would ask, but Larry
            answers questions like this for anyone. Watch as Larry delivers
            equalization math, FLA citations, and a clear action list.
          </p>
        </div>

        {/* The question card */}
        <div className="max-w-3xl mx-auto mb-8">
          <div className="rounded-xl bg-indigo-600 text-white p-5 sm:p-6 shadow-lg">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-white/20 flex items-center justify-center mt-0.5">
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div>
                <p className="text-xs font-semibold text-indigo-200 mb-1">Lawyer asks:</p>
                <p className="text-sm sm:text-base leading-relaxed">
                  &ldquo;My client&apos;s spouse is claiming she has no right to the matrimonial home because
                  she&apos;s not on title — and he&apos;s trying to sell before equalization. Home purchased
                  for $650K, now worth $1.8M, $400K mortgage remaining. She contributed $150K from
                  a pre-marriage inheritance. What are her rights under the Family Law Act and what
                  urgent relief should I seek?&rdquo;
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* GIF demo */}
        <div className="max-w-4xl mx-auto rounded-2xl overflow-hidden shadow-2xl border border-slate-200">
          <div className="bg-slate-900 px-4 py-2.5 flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-400" />
            <div className="w-3 h-3 rounded-full bg-yellow-400" />
            <div className="w-3 h-3 rounded-full bg-green-400" />
            <span className="ml-3 text-xs text-slate-400">Larry&apos;s Response</span>
          </div>
          <Image
            src="/larry_video_1.gif"
            alt="Larry analyzing a family law question — delivering equalization calculations, FLA citations, and urgent relief recommendations"
            width={2044}
            height={1244}
            className="w-full h-auto"
            unoptimized
          />
        </div>

        {/* What the response includes */}
        <div className="mt-10 max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-white border border-slate-100 shadow-sm">
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center">
              <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Equalization math</h3>
              <p className="mt-1 text-xs text-slate-500">Net family property calculations with section-by-section FLA breakdown</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4 rounded-xl bg-white border border-slate-100 shadow-sm">
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center">
              <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Verified citations</h3>
              <p className="mt-1 text-xs text-slate-500">Leading cases and FLA sections — every reference checked against CanLII</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4 rounded-xl bg-white border border-slate-100 shadow-sm">
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center">
              <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Action checklist</h3>
              <p className="mt-1 text-xs text-slate-500">Urgent motions, preservation orders, and next steps — ready to act on</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
