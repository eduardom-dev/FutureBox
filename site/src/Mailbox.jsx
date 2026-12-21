import React, { useState, useEffect } from "react";
import { ArrowUpRight, Clock3, PenLine, LockKeyhole, MailOpen, Mail, RefreshCw } from "lucide-react";
import { Brand, Envelope, Stamp } from "./Art";
import { Dialog, Composer, Reader } from "./Dialogs";
import { statusOf, dateText, countdown } from "./time";

function LetterCard({ letter, now, view }) {
  const status = statusOf(letter, now);
  const Icon = { Ready: Mail, Opened: MailOpen, Sealed: LockKeyhole }[status];
  const locked = status === "Sealed";
  return (
    <button className={`letter ${letter.paper}`} onClick={() => view(letter)}>
      <div className="cardTop">
        <span className={`status ${status}`}>
          <Icon size={13} strokeWidth={2.2} />
          {status}
        </span>
        <Stamp paper={letter.paper} />
      </div>
      <h3>{letter.title}</h3>
      <p>Written {dateText(letter.created_at)}</p>
      <div className="cardBottom">
        {locked ? (
          <>
            <Clock3 size={16} />
            Opens in {countdown(letter.unlock_at, now)}
          </>
        ) : status === "Ready" ? (
          "Open letter"
        ) : (
          "Read again"
        )}
        <ArrowUpRight size={18} />
      </div>
    </button>
  );
}

export default function Mailbox({ box, account, demo = false }) {
  const [letters, setLetters] = useState([]);
  const [now, setNow] = useState(Date.now);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    let clock;
    setLoading(true);
    setFailure("");
    box
      .list()
      .then((data) => {
        if (!active) return;
        setLetters(data.letters);
        // Anchor the countdown to the server's clock, then count elapsed time.
        const start = performance.now();
        const server = Date.parse(data.now);
        setNow(server);
        clock = setInterval(() => setNow(server + performance.now() - start), 1000);
      })
      .catch((e) => {
        if (active) setFailure(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      clearInterval(clock);
    };
  }, [box, refresh]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  function show(next) {
    setError("");
    setModal(next);
  }
  async function run(action) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function save(input) {
    run(async () => {
      const row = await box.create(input);
      setLetters((old) => [row, ...old]);
      show(null);
      setNotice("Letter sealed until " + dateText(row.unlock_at, true) + ".");
    });
  }
  function open(letter) {
    run(async () => {
      const result = await box.open(letter.id);
      setLetters((rows) => rows.map((row) => (row.id === letter.id ? { ...row, opened: true } : row)));
      show({ type: "view", letter: result });
    });
  }
  function view(letter) {
    show({ type: "view", letter });
    if (statusOf(letter, now) !== "Sealed") open(letter);
  }

  const dialogProps = { busy, error };
  return (
    <>
      <header>
        <div className="wrap top">
          <Brand />
          {account}
        </div>
      </header>
      <main className="wrap">
        <section className="hero">
          <div className="heroCopy">
            <h1>
              Dear <em>future me,</em>
            </h1>
            <p>Write a letter today. Choose when it finds you.</p>
            <button
              className="primary"
              disabled={loading || !!failure}
              onClick={() => show({ type: "compose" })}
            >
              <PenLine size={18} />
              Write a letter
            </button>
          </div>
          <Envelope />
        </section>
        <section aria-label="My letters" className="library">
          <div className="sectionTitle">
            <h2>My letters</h2>
          </div>
          {loading ? (
            <p className="empty" role="status">
              Opening your mailbox…
            </p>
          ) : failure ? (
            <div className="empty" role="alert">
              {failure}
              <button className="secondary" onClick={() => setRefresh((n) => n + 1)}>
                <RefreshCw size={16} />
                Try again
              </button>
            </div>
          ) : letters.length === 0 ? (
            <div className="empty">
              <Mail size={30} />
              <h3>Your first letter starts here.</h3>
              <p>Choose “Write a letter” to leave yourself a note.</p>
            </div>
          ) : (
            <div className="cards">
              {letters.map((letter) => (
                <LetterCard key={letter.id} {...{ letter, now, view }} />
              ))}
            </div>
          )}
        </section>
      </main>
      <footer className="wrap">
        {demo
          ? "Sample mailbox · Changes disappear on refresh."
          : "FutureBox · Letters to your future self"}
      </footer>
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
      {modal && (
        <Dialog close={() => show(null)} busy={busy}>
          {modal.type === "compose" && <Composer {...{ now, save, ...dialogProps }} />}
          {modal.type === "view" && <Reader letter={modal.letter} {...{ now, open, ...dialogProps }} />}
        </Dialog>
      )}
    </>
  );
}
