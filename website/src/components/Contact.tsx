"use client";

import { useState, type FormEvent } from "react";

export default function Contact() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");

    const form = e.currentTarget;
    const data = new FormData(form);

    try {
      const res = await fetch("https://formsubmit.co/ajax/larry.legal.assistant@gmail.com", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          organization: data.get("organization"),
          message: data.get("message"),
          _subject: "Larry Custom Deployment Inquiry",
        }),
      });

      if (res.ok) {
        setStatus("sent");
        form.reset();
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  }

  return (
    <section id="contact" className="py-20 sm:py-28 bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 relative overflow-hidden">
      {/* Pattern */}
      <div
        className="absolute inset-0 opacity-5"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-start">
          {/* Left — Custom Solutions pitch */}
          <div className="text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/15 border border-violet-400/25 mb-6">
              <svg className="w-3.5 h-3.5 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span className="text-xs font-semibold text-violet-300">Custom Solutions</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Build a Custom Larry for your firm
            </h2>
            <p className="mt-4 text-lg text-blue-100/70">
              Interested in a Custom Larry deployment? Get in touch — we&apos;ll scope out
              exactly what your office needs, from email and drive integration to full
              case management.
            </p>

            <div className="mt-8 space-y-4">
              {[
                "We assess your firm's workflows and data sources",
                "Larry is configured with access to your systems",
                "Your team gets a dedicated AI assistant that knows your cases",
              ].map((step, i) => (
                <div key={step} className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-7 h-7 rounded-full bg-violet-500/20 border border-violet-400/30 flex items-center justify-center">
                    <span className="text-xs font-bold text-violet-300">{i + 1}</span>
                  </div>
                  <p className="text-sm text-slate-300 pt-1">{step}</p>
                </div>
              ))}
            </div>

            {/* Self-serve CTA */}
            <div className="mt-10 p-5 rounded-xl bg-white/5 border border-white/10">
              <p className="text-sm text-slate-300 mb-3">
                Just want to try the standard version? Start chatting for free — no signup required.
              </p>
              <a
                href="https://wa.me/12895441110?text=Hi%20Larry%2C%20I%20have%20a%20legal%20question%20I%20need%20help%20with."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-green-500 text-white text-sm font-semibold rounded-lg hover:bg-green-600 transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                Try Larry Free on WhatsApp
              </a>
            </div>
          </div>

          {/* Right — Contact form */}
          <div>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-6 sm:p-8">
              <h3 className="text-xl font-bold text-white mb-2">Request a Custom Deployment</h3>
              <p className="text-sm text-slate-400 mb-6">
                Tell us about your firm and we&apos;ll put together a tailored proposal.
              </p>

              {status === "sent" ? (
                <div className="p-8 rounded-2xl bg-green-500/10 border border-green-400/20">
                  <svg className="w-12 h-12 text-green-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <h3 className="text-lg font-semibold text-white text-center">Request received</h3>
                  <p className="mt-2 text-sm text-green-200/70 text-center">
                    We&apos;ll be in touch within 24 hours to discuss your firm&apos;s needs.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <input type="hidden" name="_captcha" value="false" />
                  <input
                    type="text"
                    name="name"
                    placeholder="Your name"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-blue-400/20 text-white placeholder-blue-300/50 focus:outline-none focus:ring-2 focus:ring-violet-400/40 text-sm"
                  />
                  <input
                    type="email"
                    name="email"
                    placeholder="Work email"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-blue-400/20 text-white placeholder-blue-300/50 focus:outline-none focus:ring-2 focus:ring-violet-400/40 text-sm"
                  />
                  <input
                    type="text"
                    name="organization"
                    placeholder="Law firm / organization"
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-blue-400/20 text-white placeholder-blue-300/50 focus:outline-none focus:ring-2 focus:ring-violet-400/40 text-sm"
                  />
                  <textarea
                    name="message"
                    placeholder="Tell us about your firm — practice areas, team size, systems you use (optional)"
                    rows={4}
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-blue-400/20 text-white placeholder-blue-300/50 focus:outline-none focus:ring-2 focus:ring-violet-400/40 text-sm resize-none"
                  />
                  <button
                    type="submit"
                    disabled={status === "sending"}
                    className="w-full px-6 py-3.5 bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-violet-500 hover:to-indigo-500 transition-all text-sm disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-violet-900/20"
                  >
                    {status === "sending" ? "Sending..." : "Get a Custom Proposal"}
                  </button>
                  {status === "error" && (
                    <p className="text-sm text-red-300">
                      Something went wrong. Please try again or email us directly.
                    </p>
                  )}
                </form>
              )}
              <p className="mt-4 text-xs text-blue-300/50 text-center">
                Or email us directly at{" "}
                <a href="mailto:larry.legal.assistant@gmail.com" className="underline hover:text-blue-200">
                  larry.legal.assistant@gmail.com
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
