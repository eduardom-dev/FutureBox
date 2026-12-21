import React, { useEffect, useRef, useState } from "react";
import { X, Check, LockKeyhole, MailOpen } from "lucide-react";
import { Stamp, papers } from "./Art";
import { dateText, countdown, localTime } from "./time";

export function Dialog({ close, busy, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const modal = ref.current;
    modal.showModal();
    return () => modal.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <button className="close icon" type="button" onClick={close} disabled={busy} aria-label="Close">
        <X />
      </button>
      {children}
    </dialog>
  );
}

export function Cover({ title, setTitle, paper, setPaper }) {
  return (
    <>
      <label>
        Title
        <input
          required
          value={title}
          maxLength={80}
          placeholder="Give your letter a title"
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <fieldset>
        <legend>Choose a stamp</legend>
        <div className="choices">
          {Object.keys(papers).map((key) => (
            <button
              key={key}
              type="button"
              aria-label={papers[key].name}
              className="choice"
              aria-pressed={key === paper}
              onClick={() => setPaper(key)}
            >
              <Stamp paper={key} />
              {key === paper && <Check size={15} />}
            </button>
          ))}
        </div>
      </fieldset>
    </>
  );
}

export function Composer({ now, save, busy, error }) {
  const [title, setTitle] = useState("");
  const [paper, setPaper] = useState("lilac");
  const [message, setMessage] = useState("");
  const [preset, setPreset] = useState("30 days");
  const [custom, setCustom] = useState(localTime(now + 86400000));
  const presets = {
    "1 minute": 60000,
    "7 days": 7 * 86400000,
    "30 days": 30 * 86400000,
    "1 year": 365 * 86400000,
  };
  const target = preset === "Pick date" ? Date.parse(custom) : now + presets[preset];
  const isFuture = Number.isFinite(target) && target > now;
  function submit(event) {
    event.preventDefault();
    if (!isFuture || !title.trim() || !message.trim()) return;
    save({
      title: title.trim(),
      paper,
      message: message.trim(),
      unlock_at: new Date(target).toISOString(),
    });
  }
  return (
    <form onSubmit={submit}>
      <h2 id="dialog-title">Write a letter</h2>
      <Cover {...{ title, setTitle, paper, setPaper }} />
      <label>
        Your letter
        <textarea
          value={message}
          required
          maxLength={4000}
          rows="5"
          placeholder="Dear future me,&#10;There’s something I want you to remember…"
          onChange={(e) => setMessage(e.target.value)}
        />
      </label>
      <fieldset>
        <legend>Open in</legend>
        <div className="presets">
          {[...Object.keys(presets), "Pick date"].map((option) => (
            <button
              type="button"
              key={option}
              aria-pressed={option === preset}
              onClick={() => setPreset(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </fieldset>
      {preset === "Pick date" && (
        <label>
          Opening date and time
          <input
            type="datetime-local"
            min={localTime(now)}
            value={custom}
            required
            onChange={(e) => setCustom(e.target.value)}
          />
        </label>
      )}
      <p className="hint">
        {isFuture
          ? "Once sealed, your words stay hidden until " + dateText(target, true) + " (local time)."
          : "Choose a date and time in the future."}
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="primary wide" disabled={busy || !isFuture || !title.trim() || !message.trim()}>
        <LockKeyhole size={17} />
        {busy ? "Sealing…" : "Seal letter"}
      </button>
    </form>
  );
}

export function Reader({ letter, now, open, busy, error }) {
  const sealed = now < Date.parse(letter.unlock_at);
  return (
    <div className="reader">
      <Stamp paper={letter.paper} />
      <span className="eyebrow">
        {letter.message ? "From your past self" : sealed ? "Sealed until" : "Ready to open"}
      </span>
      <h2 id="dialog-title">{letter.title}</h2>
      {letter.message ? (
        <>
          <p className="hint">
            Written {dateText(letter.created_at)} · Unlocked {dateText(letter.unlock_at)}
          </p>
          <div className="message" dir="auto">
            {letter.message}
          </div>
        </>
      ) : (
        <>
          <p>{dateText(letter.unlock_at, true)}</p>
          {sealed ? (
            <div className="timer">
              <LockKeyhole size={19} />
              {countdown(letter.unlock_at, now)} remaining
            </div>
          ) : (
            <button disabled={busy} className="primary" onClick={() => open(letter)}>
              <MailOpen size={18} />
              Open letter
            </button>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  );
}

export function EditCover({ letter, save, busy, error }) {
  const [title, setTitle] = useState(letter.title);
  const [paper, setPaper] = useState(letter.paper);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(letter.id, { title: title.trim(), paper });
      }}
    >
      <h2 id="dialog-title">Edit cover</h2>
      <p className="hint">The message and opening time will stay the same.</p>
      <Cover {...{ title, setTitle, paper, setPaper }} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="primary" disabled={busy || !title.trim()}>
        {busy ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

export function ConfirmDelete({ letter, remove, close, busy, error }) {
  return (
    <div className="confirm">
      <h2 id="dialog-title">Delete this letter?</h2>
      <p>“{letter.title}” and its message will be permanently removed. This can’t be undone.</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div>
        <button className="secondary" onClick={close} disabled={busy}>
          Cancel
        </button>
        <button className="primary danger" onClick={() => remove(letter.id)} disabled={busy}>
          {busy ? "Deleting…" : "Delete letter"}
        </button>
      </div>
    </div>
  );
}
