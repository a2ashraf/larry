import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function PrivacyPolicy() {
  return (
    <>
      <Navbar />
      <main className="pt-24 pb-20 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-slate-900">Privacy Policy</h1>
          <p className="mt-2 text-sm text-slate-400">Last updated: March 25, 2026</p>

          <div className="mt-8 prose prose-slate prose-sm max-w-none">
            <h2>1. Introduction</h2>
            <p>
              This Privacy Policy explains how Larry (&ldquo;the Service&rdquo;), operated by Ahsan Ashraf (&ldquo;we&rdquo;, &ldquo;us&rdquo;, &ldquo;our&rdquo;), collects, uses, and protects your personal information when you use our AI-powered legal research tool.
            </p>

            <h2>2. Information We Collect</h2>

            <h3>2.1 Information You Provide</h3>
            <ul>
              <li><strong>Google Account Information:</strong> When you sign in with Google, we receive your name, email address, and profile picture from Google. We do not receive or store your Google password.</li>
              <li><strong>Chat Messages:</strong> The questions you ask Larry and the responses generated are processed to provide the Service.</li>
              <li><strong>Location Data:</strong> If you choose to share your location (optional), we use it to find nearby services such as Collision Reporting Centres. Location data is not stored after the request is processed.</li>
            </ul>

            <h3>2.2 Information Collected Automatically</h3>
            <ul>
              <li><strong>Usage Data:</strong> We track the number of queries per day for rate limiting purposes. This is stored temporarily and resets daily.</li>
              <li><strong>Log Data:</strong> Standard server logs may include IP addresses, browser type, and timestamps for security and debugging purposes.</li>
            </ul>

            <h2>3. How We Use Your Information</h2>
            <p>We use your information to:</p>
            <ul>
              <li>Authenticate your identity and provide access to the Service</li>
              <li>Process your legal research queries and generate responses</li>
              <li>Enforce usage limits and prevent abuse</li>
              <li>Improve the Service and fix issues</li>
              <li>Communicate with you about the Service if necessary</li>
            </ul>

            <h2>4. How We Process Chat Messages</h2>
            <p>
              Your chat messages are sent to our AI processing system to generate responses. Messages are processed in real-time and are not permanently stored on our servers after the session ends. We do not use your conversations to train AI models. Chat history is maintained only for the duration of your browser session.
            </p>

            <h2>5. Information Sharing</h2>
            <p>We do not sell your personal information. We may share information with:</p>
            <ul>
              <li><strong>AI Service Providers:</strong> Your queries are processed by third-party AI models (Anthropic Claude, Google Gemini) to generate responses. These providers have their own privacy policies.</li>
              <li><strong>Legal Data Providers:</strong> Queries may be sent to Canadian legal databases (CanLII, A2AJ) to retrieve case law and legislation. These are public legal databases.</li>
              <li><strong>Law Enforcement:</strong> We may disclose information if required by law or in response to a valid legal process.</li>
            </ul>

            <h2>6. Data Retention</h2>
            <ul>
              <li><strong>Account Information:</strong> Retained as long as you use the Service.</li>
              <li><strong>Chat Messages:</strong> Not permanently stored. Session data is cleared when your browser session ends.</li>
              <li><strong>Usage Counts:</strong> Reset daily. No historical usage data is retained.</li>
              <li><strong>Location Data:</strong> Used only for the immediate request and not stored.</li>
            </ul>

            <h2>7. Data Security</h2>
            <p>
              We implement reasonable security measures to protect your information, including encrypted connections (HTTPS), token-based authentication, and rate limiting. However, no method of transmission over the internet is 100% secure, and we cannot guarantee absolute security.
            </p>

            <h2>8. Your Rights</h2>
            <p>Depending on your jurisdiction, you may have the right to:</p>
            <ul>
              <li>Access the personal information we hold about you</li>
              <li>Request correction of inaccurate information</li>
              <li>Request deletion of your information</li>
              <li>Withdraw consent for data processing</li>
              <li>Lodge a complaint with a data protection authority</li>
            </ul>
            <p>
              To exercise any of these rights, contact us at{" "}
              <a href="mailto:larry.legal.assistant@gmail.com" className="text-blue-600 hover:text-blue-800">
                larry.legal.assistant@gmail.com
              </a>.
            </p>

            <h2>9. Cookies</h2>
            <p>
              We use essential cookies for authentication and session management. These are strictly necessary for the Service to function and cannot be disabled. We do not use advertising or tracking cookies.
            </p>

            <h2>10. Children&apos;s Privacy</h2>
            <p>
              The Service is not intended for users under 18 years of age. We do not knowingly collect personal information from children. If you believe a child has provided us with personal information, please contact us and we will delete it.
            </p>

            <h2>11. Canadian Privacy Law Compliance</h2>
            <p>
              We comply with the <em>Personal Information Protection and Electronic Documents Act</em> (PIPEDA) and applicable provincial privacy legislation. Personal information is processed and stored in Canada and the United States (via our hosting provider).
            </p>

            <h2>12. Changes to This Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. Changes will be posted on this page with an updated date. Continued use of the Service after changes constitutes acceptance.
            </p>

            <h2>13. Contact Us</h2>
            <p>
              For questions or concerns about this Privacy Policy, contact us at:{" "}
              <a href="mailto:larry.legal.assistant@gmail.com" className="text-blue-600 hover:text-blue-800">
                larry.legal.assistant@gmail.com
              </a>
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
