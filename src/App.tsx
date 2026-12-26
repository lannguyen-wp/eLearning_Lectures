import { useState, type ReactNode } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { DashboardPage } from "./pages/DashboardPage";
import { LecturePage } from "./pages/LecturePage";
import { LoginPage } from "./pages/LoginPage";
import {
  authenticateUser,
  getUserRole,
  type UserRole,
} from "./engine/userData";

interface LocalSession {
  email: string;
  role: UserRole;
}

interface ProtectedRouteProps {
  session: LocalSession | null;
  children: ReactNode;
}

const SESSION_STORAGE_KEY = "mru_geog4553_session_v1";

function readSavedSession(): LocalSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("email" in parsed) ||
      typeof parsed.email !== "string"
    ) {
      return null;
    }

    const role = getUserRole(parsed.email);
    return role ? { email: parsed.email, role } : null;
  } catch {
    return null;
  }
}

export function App() {
  const [session, setSession] = useState<LocalSession | null>(readSavedSession);
  const [sessionError, setSessionError] = useState<string | null>(null);

  function signIn(
    email: string,
    accessCode: string,
    keepSignedIn: boolean
  ): string | null {
    if (!authenticateUser(email, accessCode)) {
      return "The email or password is incorrect.";
    }

    const role = getUserRole(email);
    if (!role) {
      return "This account does not have a supported role.";
    }

    const nextSession = { email, role };
    try {
      if (keepSignedIn) {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextSession));
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      return "Could not save your local session. Try unchecking the save option.";
    }

    setSessionError(null);
    setSession(nextSession);
    return null;
  }

  function signOut() {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      setSessionError("Could not clear the saved local session.");
      return;
    }

    setSessionError(null);
    setSession(null);
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            session ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <LoginPage onSignIn={signIn} sessionError={sessionError} />
            )
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute session={session}>
              <DashboardPage
                signedInEmail={session?.email ?? ""}
                onSignOut={signOut}
                sessionError={sessionError}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/lectures/:lectureId"
          element={
            <ProtectedRoute session={session}>
              <LecturePage
                signedInEmail={session?.email ?? ""}
                userRole={session?.role ?? "student"}
                onSignOut={signOut}
                sessionError={sessionError}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/"
          element={
            <Navigate
              to={session ? "/dashboard" : "/login"}
              replace
            />
          }
        />
        <Route
          path="*"
          element={
            <Navigate
              to={session ? "/dashboard" : "/login"}
              replace
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

function ProtectedRoute({ session, children }: ProtectedRouteProps) {
  const location = useLocation();

  if (!session) {
    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    );
  }

  return children;
}

export default App;