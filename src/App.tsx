import { useEffect, useState } from "react";
import { getSession } from "./features/auth/api";
import { LoginPage } from "./features/auth/LoginPage";
import { SkillsPage } from "./features/skills/SkillsPage";

type AuthState = "loading" | "authenticated" | "anonymous";

export function App() {
  const [authState, setAuthState] = useState<AuthState>("loading");

  useEffect(() => {
    getSession()
      .then(() => setAuthState("authenticated"))
      .catch(() => setAuthState("anonymous"));
  }, []);

  if (authState === "loading") {
    return (
      <main className="app-loading">
        <span className="loader" />
        <p>Skill Notebook을 준비하는 중...</p>
      </main>
    );
  }

  if (authState === "anonymous") {
    return <LoginPage onLogin={() => setAuthState("authenticated")} />;
  }

  return <SkillsPage onLogout={() => setAuthState("anonymous")} />;
}
