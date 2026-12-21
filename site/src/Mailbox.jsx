import React, { useState, useEffect } from "react";
import { PenLine, Mail, RefreshCw } from "lucide-react";
import { Brand, Envelope } from "./Art";
import { Dialog, Composer, Reader, EditCover, ConfirmDelete } from "./Dialogs";
import { statusOf, dateText } from "./time";
import LetterLibrary from "./LetterLibrary";

export default function Mailbox({ box, account, demo = false }) {
  const [letters, setLetters] = useState([]);
  const [now, setNow] = useState(Date.now);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [resetFilters, setResetFilters] = useState(0);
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
      setResetFilters((n) => n + 1);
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

  function edit(id, cover) {
    run(async () => {
      const saved = await box.edit(id, cover);
      setLetters((rows) => rows.map((row) => (row.id === id ? saved : row)));
      show(null);
      setNotice("Cover updated.");
    });
  }
  function remove(id) {
    run(async () => {
      await box.remove(id);
      setLetters((rows) => rows.filter((row) => row.id !== id));
      show(null);
      setNotice("Letter deleted.");
    });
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
          {(loading || failure || !letters.length) && <h2>My letters</h2>}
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
            <LetterLibrary key={resetFilters} {...{ letters, now, view, show }} />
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
          {modal.type === "edit" && <EditCover letter={modal.letter} save={edit} {...dialogProps} />}
          {modal.type === "delete" && (
            <ConfirmDelete
              letter={modal.letter}
              remove={remove}
              close={() => show(null)}
              {...dialogProps}
            />
          )}
        </Dialog>
      )}
    </>
  );
}
