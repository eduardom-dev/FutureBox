import React, { useState } from "react";
import {
  ArrowUpRight,
  Clock3,
  LockKeyhole,
  MailOpen,
  Mail,
  Pencil,
  Trash2,
  Search,
  ArrowDownUp,
} from "lucide-react";
import { Stamp } from "./Art";
import { statusOf, dateText, countdown } from "./time";

function LetterCard({ letter, now, view, show }) {
  const status = statusOf(letter, now);
  const Icon = { Ready: Mail, Opened: MailOpen, Sealed: LockKeyhole }[status];
  return (
    <article className={`letter ${letter.paper}`}>
      <button className="letterButton" onClick={() => view(letter)}>
        <span className="cardTop">
          <span className={`status ${status}`}>
            <Icon size={13} strokeWidth={2.2} />
            {status}
          </span>
          <Stamp paper={letter.paper} />
        </span>
        <span className="cardTitle">{letter.title}</span>
        <span className="written">Written {dateText(letter.created_at)}</span>
        <span className="cardBottom">
          {status === "Sealed" ? (
            <>
              <Clock3 size={16} />
              Opens in {countdown(letter.unlock_at, now)}
            </>
          ) : (
            <>
              {status === "Ready" ? "Open letter" : "Read again"}
              <ArrowUpRight size={17} />
            </>
          )}
        </span>
      </button>
      <div className="cardTools">
        <button
          aria-label={`Edit cover for ${letter.title}`}
          title="Edit cover"
          onClick={() => show({ type: "edit", letter })}
        >
          <Pencil />
        </button>
        <button
          aria-label={`Delete ${letter.title}`}
          title="Delete letter"
          onClick={() => show({ type: "delete", letter })}
        >
          <Trash2 />
        </button>
      </div>
    </article>
  );
}

export default function LetterLibrary({ letters, now, view, show }) {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("Newest");
  const counts = { All: letters.length, Sealed: 0, Ready: 0, Opened: 0 };
  for (const letter of letters) counts[statusOf(letter, now)]++;
  const matches = letters.filter((letter) => {
    const inTab = filter === "All" || statusOf(letter, now) === filter;
    return inTab && letter.title.toLowerCase().includes(search.trim().toLowerCase());
  });
  matches.sort((a, b) => {
    const written = Date.parse(a.created_at) - Date.parse(b.created_at);
    if (sort === "Soonest") {
      const left = Date.parse(a.unlock_at),
        right = Date.parse(b.unlock_at);
      if (left <= now !== right <= now) return left > now ? -1 : 1;
      return left > now ? left - right : right - left;
    }
    return sort === "Oldest" ? written : -written;
  });
  return (
    <>
      <div className="sectionTitle">
        <h2>My letters</h2>
        <div className="tools">
          <div className="search">
            <Search size={17} />
            <input
              type="search"
              aria-label="Search letters"
              placeholder="Search letters"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="sort">
            <ArrowDownUp size={16} />
            <select aria-label="Sort letters" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="Newest">Newest first</option>
              <option value="Oldest">Oldest first</option>
              <option value="Soonest">Opens next</option>
            </select>
          </div>
        </div>
      </div>
      <div className="filters" role="group" aria-label="Letter status">
        {Object.keys(counts).map((name) => (
          <button key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
            {name}
            <span>{counts[name]}</span>
          </button>
        ))}
      </div>
      {matches.length > 0 ? (
        <div className="cards">
          {matches.map((letter) => (
            <LetterCard key={letter.id} {...{ letter, now, view, show }} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3>No matching letters</h3>
          <button
            className="secondary"
            onClick={() => {
              setFilter("All");
              setSearch("");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </>
  );
}
