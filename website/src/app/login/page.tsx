import { signIn } from "@/lib/auth";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900">
      <div className="max-w-sm w-full mx-4">
        <div className="text-center mb-8">
          <div className="text-4xl mb-3">&#9878;&#65039;</div>
          <h1 className="text-2xl font-bold text-white">Chat with Larry</h1>
          <p className="mt-2 text-sm text-blue-200/70">
            Sign in to access Larry, your Canadian legal research assistant.
          </p>
        </div>

        <div className="bg-white/5 border border-blue-400/20 rounded-2xl p-8">
          <form
            action={async () => {
              "use server";
              await signIn("google", { redirectTo: "/chat" });
            }}
          >
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-3 px-6 py-3.5 bg-white text-slate-900 font-semibold rounded-xl hover:bg-blue-50 transition-colors text-sm"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Continue with Google
            </button>
          </form>

          <p className="mt-6 text-xs text-blue-300/50 text-center leading-relaxed">
            By signing in, you agree that Larry provides legal information for
            educational purposes only — not legal advice.
          </p>
        </div>

        <p className="mt-6 text-center">
          <a
            href="/"
            className="text-sm text-blue-300/60 hover:text-blue-200 transition-colors"
          >
            &larr; Back to homepage
          </a>
        </p>
      </div>
    </div>
  );
}
