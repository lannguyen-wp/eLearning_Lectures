import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { SiteFooter, SiteHeader } from "../components/layout/SiteHeaderFooter";

const COURSE_TITLE = "GEOG4453 - Advanced Spatial Analysis and GIS";
const DEMO_USER_EMAIL = "demo.dev@mtroyal.ca";
const DEMO_USER_ACCESS_CODE = "R8kP4v2M";

interface LoginPageProps {
  onSignIn: (
    email: string,
    accessCode: string,
    keepSignedIn: boolean
  ) => string | null;
  sessionError?: string | null;
}

interface LoginLocationState {
  from?: {
    pathname?: unknown;
  };
}

export function LoginPage({ onSignIn, sessionError }: LoginPageProps) {
  const [email, setEmail] = useState(DEMO_USER_EMAIL);
  const [accessCode, setAccessCode] = useState(DEMO_USER_ACCESS_CODE);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [signInError, setSignInError] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      setSignInError("Please enter a valid email address.");
      return;
    }
    if (!accessCode.trim()) {
      setSignInError("Please enter your password or access code.");
      return;
    }

    const error = onSignIn(normalizedEmail, accessCode, keepSignedIn);
    if (error) {
      setSignInError(error);
      return;
    }

    const state = location.state as LoginLocationState | null;
    const requestedPath = state?.from?.pathname;
    const destination =
      typeof requestedPath === "string" &&
      (requestedPath === "/dashboard" ||
        requestedPath.startsWith("/lectures/"))
        ? requestedPath
        : "/dashboard";

    setSignInError(null);
    navigate(destination, { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7f9] text-slate-900 antialiased">
      <SiteHeader courseTitle={COURSE_TITLE} signedInEmail={null} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {sessionError ? (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {sessionError}
          </div>
        ) : null}
        <section className="flex min-h-[calc(100vh-14rem)] items-center justify-center py-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-6 shadow-md sm:p-8">
            <form className="space-y-4" onSubmit={handleSubmit} noValidate>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Sign in to continue
                </h2>
              </div>

              <div>
                <label
                  htmlFor="user-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Email
                </label>
                <input
                  id="user-email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  placeholder="demo.dev@mtroyal.ca"
                  autoComplete="username"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#083754] focus:ring-2 focus:ring-[#083754]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="access-code"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Password / Access Code
                </label>
                <input
                  id="access-code"
                  name="code"
                  type="password"
                  value={accessCode}
                  onChange={(event) => setAccessCode(event.target.value)}
                  required
                  placeholder="Enter password"
                  autoComplete="current-password"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#083754] focus:ring-2 focus:ring-[#083754]/20"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 pt-0.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  onChange={(event) => setKeepSignedIn(event.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#083754] focus:ring-[#083754]"
                />
                <span>Keep me signed in on this device</span>
              </label>

              {signInError ? (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {signInError}
                </p>
              ) : null}

              <button
                type="submit"
                className="w-full rounded-lg bg-[#083754] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#05263b] focus:outline-none focus:ring-2 focus:ring-[#083754]/40"
              >
                Sign In
              </button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-4 text-center text-[11px] leading-relaxed text-slate-500">
              <p>Access is intended for GEOG4453 course users.</p>
              <p className="mt-1">
                For assistance, contact the Department of Earth and
                Environmental Sciences.
              </p>
            </div>
          </div>
        </section>
      </main>
      <div className="mt-4">
        <SiteFooter />
      </div>
    </div>
  );
}
