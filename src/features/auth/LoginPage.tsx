import { useState, type FormEvent } from "react";
import { BookOpen, LockKeyhole } from "lucide-react";
import { login } from "./api";

interface LoginPageProps {
  onLogin: () => void;
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsPending(true);

    try {
      await login(id, password);
      onLogin();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "로그인에 실패했습니다.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div className="brand-mark"><BookOpen size={25} /></div>
        <div className="login-copy">
          <p className="eyebrow">MY AI COMMAND LIBRARY</p>
          <h1 id="login-title">Skill Notebook</h1>
          <p>자주 쓰는 AI 명령을 한곳에서 관리하세요.</p>
        </div>
        <form className="login-form" onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="login-id">아이디</label>
          <input
            className="text-input"
            id="login-id"
            autoComplete="username"
            value={id}
            onChange={(event) => setId(event.target.value)}
            placeholder="아이디 입력"
            required
          />
          <label className="field-label" htmlFor="login-password">비밀번호</label>
          <input
            className="text-input"
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="비밀번호 입력"
            required
          />
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <button className="button button-primary login-button" disabled={isPending}>
            <LockKeyhole size={17} />
            {isPending ? "로그인 중..." : "로그인"}
          </button>
        </form>
      </section>
    </main>
  );
}
