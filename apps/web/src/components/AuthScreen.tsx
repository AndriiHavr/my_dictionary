import { useState, type FormEvent } from "react";
import { ArrowRight, BookOpen, Check, Sparkles } from "lucide-react";
import type { SessionUser } from "@lml/contracts";
import { api, ApiError } from "../api.js";

interface AuthScreenProps {
  onAuthenticated(user: SessionUser): void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const result =
        mode === "login"
          ? await api.login(email, password)
          : await api.register(email, password);
      onAuthenticated(result.user);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Could not connect to LML",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="auth-shell">
      <section className="auth-story" aria-labelledby="welcome-title">
        <div className="brand brand--large">
          <span className="brand__mark">
            <BookOpen aria-hidden="true" />
          </span>
          <span>LML</span>
        </div>
        <div className="auth-story__copy">
          <p className="eyebrow">
            <Sparkles size={14} /> Your words, finally remembered
          </p>
          <h1 id="welcome-title">
            A living lexicon built from the English you actually meet.
          </h1>
          <p>
            Save a word, keep its context, hear it, find it again. No noisy
            courses and no generic decks — just your vocabulary becoming useful.
          </p>
        </div>
        <ul className="auth-benefits" aria-label="Product highlights">
          <li>
            <Check size={16} /> Context stays next to every word
          </li>
          <li>
            <Check size={16} /> Search translations as naturally as terms
          </li>
          <li>
            <Check size={16} /> Your vocabulary stays portable with JSON backups
          </li>
        </ul>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div>
            <p className="eyebrow">
              {mode === "login" ? "Welcome back" : "Start your lexicon"}
            </p>
            <h2>
              {mode === "login"
                ? "Open your dictionary"
                : "Create your account"}
            </h2>
          </div>
          <form onSubmit={submit} className="auth-form">
            <label>
              <span>Email</span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>
            <label>
              <span>Password</span>
              <input
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                placeholder="At least 8 characters"
                required
              />
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button
              className="button button--primary button--wide"
              disabled={pending}
            >
              {pending
                ? "One moment…"
                : mode === "login"
                  ? "Enter LML"
                  : "Create account"}
              {!pending && <ArrowRight size={18} />}
            </button>
          </form>
          <button
            className="auth-switch"
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError("");
            }}
          >
            {mode === "login"
              ? "New here? Create an account"
              : "Already have an account? Sign in"}
          </button>
        </div>
      </section>
    </main>
  );
}
