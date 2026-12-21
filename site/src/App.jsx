import React, { useEffect, useState } from "react";
import Mailbox from "./Mailbox";
import { makeSample } from "./sample";

export default function App() {
  const [box] = useState(makeSample);
  const [status, setStatus] = useState("Offline demo");
  useEffect(() => {
    const api = import.meta.env.VITE_API_URL;
    if (api)
      fetch(api + "/health")
        .then((r) => r.json())
        .then((data) => {
          if (data.status === "ok") setStatus("API connected");
        })
        .catch(() => setStatus("API offline"));
  }, []);
  return <Mailbox demo box={box} account={<span className="demoLabel">{status}</span>} />;
}
