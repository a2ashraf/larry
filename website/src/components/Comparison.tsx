export default function Comparison() {
  return (
    <section id="why-larry" className="py-20 sm:py-28 bg-gradient-to-b from-white to-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          <p className="text-sm font-semibold tracking-widest text-indigo-600 uppercase">
            Why Larry Is Different
          </p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            Not another chatbot. A legal research engine.
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Generic AI tools guess at the law. Larry queries the source directly.
          </p>
        </div>

        {/* Two-column comparison */}
        <div className="mt-14 grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* ChatGPT / Generic AI */}
          <div className="rounded-2xl border border-red-200 bg-red-50/50 p-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-semibold mb-5">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              Generic AI (ChatGPT, etc.)
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-4">Trained on old data. Prone to hallucination.</h3>
            <ul className="space-y-3">
              {[
                "Draws from a static training corpus — no live access to CanLII or legislation databases",
                "Frequently fabricates case names, citations, and even entire decisions that don't exist",
                "Output quality depends entirely on how well you craft the prompt",
                "Cannot verify whether a case has been overturned, distinguished, or is still good law",
                "No awareness of Ontario-specific procedural rules, forms, or deadlines",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <svg className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  <span className="text-sm text-slate-700 leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Larry */}
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold mb-5">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              Larry
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-4">Live API calls. 100% source accuracy.</h3>
            <ul className="space-y-3">
              {[
                "Makes live API calls directly to CanLII — every case and statute reflects what's actually published",
                "Digitally processes all Ontario legislation, statutes, and acts in real time — not from training data",
                "283+ consolidated Ontario statutes in a local library for instant, verified lookups",
                "Every citation is checked against the source before it reaches you — confirmed, not inferred",
                "Built-in RCP deadline calculator, Ontario court forms, and limitation period tracking",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <svg className="w-5 h-5 text-indigo-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="text-sm text-slate-700 leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Custom Solutions callout */}
        <div className="mt-16 max-w-5xl mx-auto">
          <div className="relative rounded-2xl overflow-hidden">
            {/* Gradient border effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 rounded-2xl" />
            <div className="relative m-[2px] rounded-[14px] bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-8 sm:p-10">
              {/* Badge */}
              <div className="flex items-center gap-3 mb-6">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-violet-500/20 to-indigo-500/20 border border-violet-400/30">
                  <svg className="w-4 h-4 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span className="text-sm font-semibold text-violet-300">Custom Solutions</span>
                </div>
              </div>

              <div className="grid lg:grid-cols-5 gap-8 items-start">
                <div className="lg:col-span-3">
                  <h3 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                    Turn Larry into your firm&apos;s unfair advantage
                  </h3>
                  <p className="mt-4 text-base text-slate-300 leading-relaxed">
                    The standard version of Larry is already a powerful research tool. But the real
                    leverage comes from a <span className="text-violet-300 font-medium">Custom Larry deployment</span> —
                    configured as a full AI agent with access to your firm&apos;s systems.
                  </p>
                  <p className="mt-4 text-base text-slate-300 leading-relaxed">
                    When Larry can read your emails, shared drives, and case management tools, it
                    builds a complete picture of your cases — past and present. It answers any
                    question about them, surfaces relevant documents with dates, and becomes a true
                    powerhouse assistant embedded in how your office actually works.
                  </p>
                  <a
                    href="#contact"
                    className="inline-flex items-center gap-2 mt-6 px-6 py-3 bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-violet-500 hover:to-indigo-500 transition-all text-sm shadow-lg shadow-violet-900/30"
                  >
                    Scope a Custom Deployment
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </a>
                </div>

                <div className="lg:col-span-2 space-y-4">
                  {[
                    {
                      icon: (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                      ),
                      title: "Email integration",
                      desc: "Search and summarize client correspondence instantly",
                    },
                    {
                      icon: (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                        </svg>
                      ),
                      title: "Shared drives & DMS",
                      desc: "Surface relevant documents across all your matters",
                    },
                    {
                      icon: (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                        </svg>
                      ),
                      title: "Case management",
                      desc: "Full context on every file — history, notes, deadlines",
                    },
                    {
                      icon: (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                      ),
                      title: "Private & secure",
                      desc: "Your data stays in your environment — never shared",
                    },
                  ].map((item) => (
                    <div key={item.title} className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                      <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-violet-500/15 text-violet-400 flex items-center justify-center">
                        {item.icon}
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white">{item.title}</h4>
                        <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
