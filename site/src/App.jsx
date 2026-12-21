import React, { useState, useMemo, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { LogOut } from "lucide-react";
import { Brand } from "./Art";
import { SignIn } from "./SignIn";
import Mailbox from "./Mailbox";
import { makeSample } from "./sample";
import { connectMailbox } from "./api";

const url = import.meta.env.VITE_SUPABASE_URL;
const publicKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const demo = import.meta.env.MODE === "demo";
const configured = url && publicKey && import.meta.env.VITE_API_URL;
const supabase = !demo && configured ? createClient(url, publicKey) : null;

function Demo() {
  const [box] = useState(makeSample);
  return <Mailbox demo box={box} account={<span className="demoLabel">Sample mailbox</span>} />;
}

function Account({ session }) {
  const [problem, setProblem] = useState("");
  const box = useMemo(() => connectMailbox(session.access_token), [session.access_token]);
  async function logout() {
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
    } catch {
      setProblem("Couldn’t sign out. Check your connection and retry.");
    }
  }
  const account = (
    <div className="account">
      <span className="email" title={session.user.email}>
        {session.user.email}
      </span>
      <button className="secondary" onClick={logout} aria-label="Sign out">
        <LogOut size={16} />
        <span>Sign out</span>
      </button>
      {problem && (
        <p className="toast" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
  return <Mailbox box={box} account={account} />;
}

function Session() {
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    let active = true;
    let eventReceived = false;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active && !eventReceived) setSession(data.session);
      })
      .catch(() => {
        if (active && !eventReceived) setSession(null);
      });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      eventReceived = true;
      if (active) setSession(next);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);
  if (session === undefined)
    return (
      <div className="center" role="status">
        Checking your session…
      </div>
    );
  if (!session) return <SignIn auth={supabase.auth} />;
  // A change of identity unmounts every letter, draft and filter from the old account.
  return <Account key={session.user.id} session={session} />;
}

export default function App() {
  if (demo) return <Demo />;
  if (!supabase)
    return (
      <main className="center">
        <Brand />
        <h2>Mailbox setup</h2>
        <p>Set the three site variables in the README, then restart the site.</p>
        <p>
          For a sample mailbox, run <code>npm run demo</code> in the site folder.
        </p>
      </main>
    );
  return <Session />;
}
