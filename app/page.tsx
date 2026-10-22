"use client";

import { useEffect, useState } from "react";

export default function Home() {
  const [message, setMessage] = useState("Connecting to server…");

  useEffect(() => {
    // Relative URL: next.config.ts rewrites /api/* to the Express API
    fetch("/api/health")
      .then((response) => {
        if (!response.ok) throw new Error("API request failed");
        return response.json();
      })
      .then((data) => setMessage(data.message))
      .catch(() => setMessage("Could not connect to the API"));
  }, []);

  return (
    <main>
      <h1>Invoice Review Workbench</h1>
      <p>{message}</p>
    </main>
  );
}