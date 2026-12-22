"use client";

import Image from "next/image";
import { useState } from "react";

const steps = [
  {
    number: "01",
    title: "Message Larry in plain language",
    description:
      'Ask Larry a legal question the way you would ask a colleague. "What\'s the current test for excluding evidence obtained in a warrantless vehicle search?" — no special syntax required.',
  },
  {
    number: "02",
    title: "Research runs automatically",
    description:
      "Larry searches CanLII, A2AJ, and 283+ Ontario statutes. Every citation is verified against the source database — never hallucinated. Confidence indicators show reliability: Confirmed, Analogous, or Uncertain.",
  },
  {
    number: "03",
    title: "Get practice-ready output",
    description:
      "Receive IRAC-structured research memos with comprehensive case law, precedent chains, and verified citations. Need a document? Larry drafts affidavits, motions, factums, and court forms — export to .docx.",
  },
  {
    number: "04",
    title: "Track deadlines and matters",
    description:
      "Larry monitors limitation periods, calculates RCP deadlines, and tracks filing checklists across your active matters. Never miss a deadline again.",
  },
];

export default function HowItWorks() {
  const [activeTab, setActiveTab] = useState<"lawyer" | "officer">("lawyer");

  return (
    <section id="how-it-works" className="py-20 sm:py-28 bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          <p className="text-sm font-semibold tracking-widest text-indigo-600 uppercase">
            How It Works
          </p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            From question to memo in seconds
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Ask Larry anything you&apos;d research on CanLII — and get a structured, citation-verified answer back instantly.
          </p>
        </div>

        <div className="mt-16 max-w-3xl mx-auto">
          {steps.map((step, i) => (
            <div key={step.number} className="relative flex gap-6 pb-12 last:pb-0">
              {i < steps.length - 1 && (
                <div className="absolute left-6 top-14 bottom-0 w-px bg-indigo-200" />
              )}
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
                {step.number}
              </div>
              <div className="pt-1">
                <h3 className="text-lg font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-slate-600 leading-relaxed">{step.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Phone image */}
        <div className="mt-16 max-w-2xl mx-auto rounded-2xl overflow-hidden shadow-xl">
          <Image
            src="/images/generated/feature-phone.png"
            alt="Using Larry on a phone"
            width={800}
            height={450}
            className="w-full h-auto"
          />
        </div>

        {/* Dual demo conversations */}
        <div className="mt-20 max-w-2xl mx-auto">
          {/* Tab switcher */}
          <div className="flex items-center justify-center gap-2 mb-6">
            <button
              onClick={() => setActiveTab("lawyer")}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === "lawyer"
                  ? "bg-indigo-600 text-white shadow-lg"
                  : "bg-slate-100 text-slate-500 hover:bg-slate-200"
              }`}
            >
              Lawyer asks
            </button>
            <button
              onClick={() => setActiveTab("officer")}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === "officer"
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-slate-100 text-slate-500 hover:bg-slate-200"
              }`}
            >
              Officer asks
            </button>
          </div>

          <div className="rounded-2xl bg-slate-900 p-6 sm:p-8 shadow-2xl glow-blue">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <div className="w-3 h-3 rounded-full bg-yellow-400" />
              <div className="w-3 h-3 rounded-full bg-green-400" />
              <span className="ml-3 text-sm text-slate-400">Larry Legal Assistant</span>
            </div>

            {/* Same question from both */}
            <div className="flex justify-end mb-4">
              <div className={`${activeTab === "lawyer" ? "bg-indigo-600" : "bg-blue-600"} text-white px-4 py-2.5 rounded-2xl rounded-br-md max-w-sm text-sm`}>
                Can I search a cell phone incident to arrest for drug trafficking?
              </div>
            </div>

            {/* Lawyer response */}
            {activeTab === "lawyer" && (
              <div className="flex justify-start">
                <div className="bg-slate-800 text-slate-200 px-4 py-3 rounded-2xl rounded-bl-md max-w-md text-sm leading-relaxed">
                  <p className="font-semibold text-indigo-400 mb-2">Issue: Lawfulness of cell phone search incident to arrest (SITA)</p>
                  <p className="text-xs text-slate-400 mb-2 font-medium">Rule:</p>
                  <p className="mb-2 text-xs">
                    The SCC in <span className="text-indigo-300">R v Fearon, 2014 SCC 77</span> established a four-part framework for cell phone SITA under s.8 of the <span className="text-indigo-300">Charter</span>:
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-slate-300 text-xs mb-2">
                    <li>Lawful arrest</li>
                    <li>Search truly incidental to the arrest</li>
                    <li>Nature and extent of search tailored to its purpose</li>
                    <li>Detailed, contemporaneous notes</li>
                  </ol>
                  <p className="text-xs text-slate-400 mb-1 font-medium">Application:</p>
                  <p className="text-xs text-slate-300 mb-2">
                    For CDSA trafficking charges, the search purpose must be linked to the offence — e.g., evidence of distribution networks, supplier contacts, transaction records. See also <span className="text-indigo-300">R v Nurse, 2019 ONCA 260</span> (scope limits) and <span className="text-indigo-300">R v Stairs, 2022 SCC 11</span> (SITA boundaries).
                  </p>
                  <p className="text-xs text-slate-400 font-medium">s.24(2) Grant Analysis:</p>
                  <p className="text-xs text-slate-300">
                    If conditions not met, exclusion likely — seriousness of breach is high for digital privacy (<span className="text-indigo-300">R v Vu, 2013 SCC 60</span>).
                  </p>
                </div>
              </div>
            )}

            {/* Officer response */}
            {activeTab === "officer" && (
              <div className="flex justify-start">
                <div className="bg-slate-800 text-slate-200 px-4 py-3 rounded-2xl rounded-bl-md max-w-md text-sm leading-relaxed">
                  <p className="font-semibold text-blue-400 mb-2">Short answer: Limited search only.</p>
                  <p className="mb-2">
                    Per <span className="text-blue-300">R v Fearon, 2014 SCC 77</span>, a search of a cell phone incident to arrest is permitted but subject to strict conditions:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-slate-300 text-xs">
                    <li>Arrest must be lawful</li>
                    <li>Search truly incident to arrest</li>
                    <li>Nature & extent tailored to purpose</li>
                    <li>Detailed notes of what was searched and why</li>
                  </ul>
                  <p className="mt-2 text-yellow-400/80 text-xs">
                    Risk flag: Failure to document = likely s.8 Charter breach
                  </p>
                </div>
              </div>
            )}
          </div>

          <p className="mt-4 text-center text-sm text-slate-400">
            Same question — Larry adapts the depth, structure, and focus based on your role.
          </p>
        </div>
      </div>
    </section>
  );
}
