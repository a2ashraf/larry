import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-slate-950 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center">
              <span className="text-white font-bold text-sm">L</span>
            </div>
            <span className="text-lg font-bold text-white">Larry</span>
          </div>

          <p className="text-sm text-slate-500">
            AI-powered legal research for Canadian lawyers and law firms.
          </p>

          <p className="text-xs text-slate-600">
            &copy; {new Date().getFullYear()} Larry. All rights reserved.
          </p>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-600 max-w-2xl">
            Larry provides legal information for educational purposes only and does not constitute legal advice.
            Consult a qualified lawyer for advice regarding your specific situation.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/terms" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
              Terms of Service
            </Link>
            <Link href="/privacy" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
