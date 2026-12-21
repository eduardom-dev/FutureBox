import React, { useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Brand, Envelope } from "./Art";

export function SignIn({ auth }) {
  const [creating, setCreating] = useState(false);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const credentials = { email: email.trim(), password };
      const { data, error } = creating
        ? await auth.signUp({ ...credentials, options: { emailRedirectTo: window.location.origin } })
        : await auth.signInWithPassword(credentials);
      if (error) throw error;
      if (!data.session) {
        setNotice("Check your inbox for a confirmation link. Then sign in here.");
        setCreating(false);
        setPassword("");
        setVisible(false);
      }
    } catch (e) {
      setError(e.message || "Couldn’t reach the sign-in service. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  function switchMode() {
    setCreating(!creating);
    setVisible(false);
    setError("");
    setNotice("");
    setPassword("");
  }
  return (
    <>
      <header>
        <div className="wrap top">
          <Brand />
        </div>
      </header>
      <main className="wrap authWrap">
        <section className="authArt">
          <Envelope />
          <h1>
            Dear <em>future me,</em>
          </h1>
          <p>Write a letter today. Choose when it finds you.</p>
        </section>
        <section className="authPanel">
          <h2>{creating ? "Create an account" : "Welcome back"}</h2>
          <p className="subhead">
            {creating ? "Start your own private mailbox." : "Sign in to open your private mailbox."}
          </p>
          <form onSubmit={submit}>
            <label>
              Email address
              <input
                name="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <div className="password">
              <label>
                Password
                <input
                  name="password"
                  type={visible ? "text" : "password"}
                  minLength={creating ? 8 : 1}
                  placeholder={creating ? "At least 8 characters" : "Your password"}
                  required
                  autoComplete={creating ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="icon"
                onClick={() => setVisible(!visible)}
                aria-label={visible ? "Hide password" : "Show password"}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="hint">
                {notice}
              </p>
            )}
            <button className="primary wide" disabled={busy}>
              {busy ? "One moment…" : creating ? "Create account" : "Sign in"}
              <ArrowRight size={18} />
            </button>
          </form>
          <p className="switch">
            {creating ? "Already have an account?" : "New to FutureBox?"}{" "}
            <button className="textLink" disabled={busy} onClick={switchMode}>
              {creating ? "Sign in" : "Create an account"}
            </button>
          </p>
        </section>
      </main>
    </>
  );
}
