"use client";

import { useState } from "react";

export function Newsletter({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [download, setDownload] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!email.includes("@")) {
      setState("error");
      setMessage("That email doesn't look complete.");
      return;
    }
    setState("busy");
    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as { download?: string; error?: string };
      if (data.download) {
        setDownload(data.download);
        setState("done");
        return;
      }
      setState("error");
      setMessage(data.error || "That didn't work. Try again?");
    } catch {
      setState("error");
      setMessage("Network error. Try again?");
    }
  }

  return (
    <div className={compact ? "" : "card p-7 sm:p-10"}>
      <p className="eyebrow">The free checklist</p>
      <h2 className="mt-3 font-display text-2xl sm:text-3xl">A quieter Sunday, on one page.</h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
        Leave your email and take The Reset Checklist — fifteen minutes on a Sunday, plus the house reset.
        Occasional notes from the studio, nothing else.
      </p>

      {state === "done" ? (
        <div className="mt-6">
          <a href={download} className="btn btn-primary">
            Download your PDF
          </a>
          <p className="mt-3 text-xs text-muted">A4 and US Letter are both inside. It never expires.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="newsletter-email">
            Email address
          </label>
          <input
            id="newsletter-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-full border border-sandline bg-[#fffdf8] px-5 py-3 text-sm text-ink placeholder:text-muted/70 focus:border-clay focus:outline-none"
          />
          <button type="submit" disabled={state === "busy"} className="btn btn-primary shrink-0 disabled:opacity-60">
            {state === "busy" ? "One moment…" : "Send the checklist"}
          </button>
        </form>
      )}

      {state === "error" ? <p className="mt-3 text-xs text-clay">{message}</p> : null}
      <p className="mt-3 text-[11px] text-muted">
        No spam, unsubscribe any time. See the <a href="/privacy" className="underline underline-offset-4">privacy page</a>.
      </p>
    </div>
  );
}
