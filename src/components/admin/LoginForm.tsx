"use client";

import { FormEvent, useState } from "react";
import { eventConfig } from "@/config/event";

export function LoginForm() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (response.ok) {
        window.location.assign("/admin");
        return;
      }

      if (response.status === 503) {
        setError("Host access has not been configured yet.");
      } else if (response.status === 429) {
        setError("Please wait a little while before trying again.");
      } else {
        setError("That password is not correct.");
      }
      setPending(false);
    } catch {
      setError("We couldn't reach the host desk. Please try again.");
      setPending(false);
    }
  }

  return (
    <main className="login-screen">
      <form className="login-card" onSubmit={onSubmit}>
        <p className="eyebrow">Private</p>
        <h1>Host access</h1>
        <p className="login-note">
          {eventConfig.couple.first} & {eventConfig.couple.second} · guest list
        </p>
        <label htmlFor="host-password">Password</label>
        <input
          id="host-password"
          type="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="confirm-button" disabled={pending}>
          {pending ? "Checking…" : "Enter"}
        </button>
      </form>
    </main>
  );
}
