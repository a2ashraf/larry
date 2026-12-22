import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function TermsOfService() {
  return (
    <>
      <Navbar />
      <main className="pt-24 pb-20 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-slate-900">Terms of Service</h1>
          <p className="mt-2 text-sm text-slate-400">Last updated: March 25, 2026</p>

          <div className="mt-8 prose prose-slate prose-sm max-w-none">
            <h2>1. Acceptance of Terms</h2>
            <p>
              By accessing or using Larry (&ldquo;the Service&rdquo;), operated by Ahsan Ashraf (&ldquo;we&rdquo;, &ldquo;us&rdquo;, &ldquo;our&rdquo;), you agree to be bound by these Terms of Service. If you do not agree, do not use the Service.
            </p>

            <h2>2. Description of Service</h2>
            <p>
              Larry is an AI-powered legal research and information tool. Larry provides general legal information for <strong>educational and informational purposes only</strong>. Larry is not a law firm and does not provide legal advice, legal representation, or attorney-client relationships.
            </p>

            <h2>3. Not Legal Advice</h2>
            <p>
              <strong>Nothing provided by Larry constitutes legal advice.</strong> The information provided is general in nature and may not apply to your specific situation. You should consult a qualified lawyer for advice regarding your individual circumstances. We are not responsible for any actions taken or not taken based on information provided by Larry.
            </p>

            <h2>4. Eligibility</h2>
            <p>
              You must be at least 18 years old to use the Service. By using the Service, you represent that you meet this requirement.
            </p>

            <h2>5. User Accounts</h2>
            <p>
              To access certain features, you must sign in using Google authentication. You are responsible for maintaining the security of your account and for all activities that occur under your account.
            </p>

            <h2>6. Acceptable Use</h2>
            <p>You agree not to:</p>
            <ul>
              <li>Use the Service for any unlawful purpose</li>
              <li>Attempt to gain unauthorized access to the Service or its systems</li>
              <li>Use automated bots, scrapers, or other automated means to access the Service</li>
              <li>Interfere with or disrupt the Service</li>
              <li>Impersonate any person or entity</li>
              <li>Use the Service to generate content that is harmful, threatening, or harassing</li>
            </ul>

            <h2>7. Usage Limits</h2>
            <p>
              The Service includes daily usage limits per user. These limits may be adjusted at our discretion. Attempts to circumvent usage limits may result in account suspension.
            </p>

            <h2>8. Intellectual Property</h2>
            <p>
              The Service, including its design, features, and content, is owned by us and protected by applicable intellectual property laws. Case law, statutes, and other legal materials referenced by Larry are public domain or used under applicable open-access provisions.
            </p>

            <h2>9. Disclaimer of Warranties</h2>
            <p>
              The Service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of any kind, either express or implied. We do not warrant that the Service will be uninterrupted, error-free, or that the information provided will be accurate, complete, or current. Legal information may be outdated or inapplicable to your jurisdiction.
            </p>

            <h2>10. Limitation of Liability</h2>
            <p>
              To the fullest extent permitted by law, we shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising out of or relating to your use of the Service. Our total liability shall not exceed CAD $100.
            </p>

            <h2>11. Indemnification</h2>
            <p>
              You agree to indemnify and hold us harmless from any claims, damages, losses, or expenses arising from your use of the Service or violation of these Terms.
            </p>

            <h2>12. Modifications</h2>
            <p>
              We reserve the right to modify these Terms at any time. Changes will be posted on this page with an updated date. Continued use of the Service after changes constitutes acceptance.
            </p>

            <h2>13. Termination</h2>
            <p>
              We may suspend or terminate your access to the Service at any time, with or without cause, with or without notice.
            </p>

            <h2>14. Governing Law</h2>
            <p>
              These Terms are governed by the laws of the Province of Ontario and the federal laws of Canada applicable therein, without regard to conflict of law principles.
            </p>

            <h2>15. Contact</h2>
            <p>
              For questions about these Terms, contact us at{" "}
              <a href="mailto:larry.legal.assistant@gmail.com" className="text-blue-600 hover:text-blue-800">
                larry.legal.assistant@gmail.com
              </a>.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
