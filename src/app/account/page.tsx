"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type AccountMode = "signin" | "signup";

export default function AccountPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AccountMode>("signin");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(!supabase);
  const [error, setError] = useState(supabase ? "" : "Account service is not configured for this deployment.");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setSignedInEmail(session?.user.email ?? null);
    });

    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) throw sessionError;
      setSignedInEmail(data.session?.user.email ?? null);
    }).catch((sessionError: unknown) => {
      if (active) setError(sessionError instanceof Error ? sessionError.message : "Unable to check your account session.");
    }).finally(() => {
      if (active) setReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setError("Account service is not configured for this deployment.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");
    try {
      if (mode === "signup") {
        const result = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: name, phone },
          },
        });
        if (result.error) throw result.error;
        if (!result.data.session) {
          setPendingEmail(email);
          setMode("signin");
          setMessage("Account created. Confirm the newest email to finish signing in.");
          return;
        }
        setSignedInEmail(result.data.user?.email ?? email);
      } else {
        const result = await supabase.auth.signInWithPassword({ email, password });
        if (result.error) throw result.error;
        if (!result.data.session) throw new Error("Sign-in did not create an active session. Please try again.");
        setPendingEmail("");
        setSignedInEmail(result.data.user.email ?? email);
      }
      router.replace("/orders");
    } catch (authError: unknown) {
      setError(authError instanceof Error ? authError.message : "Unable to complete account request.");
    } finally {
      setLoading(false);
    }
  }

  async function resendConfirmation() {
    if (!supabase) {
      setError("Account service is not configured for this deployment.");
      return;
    }
    if (!email) {
      setError("Enter the email address used to create your account.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: window.location.origin },
      });
      if (resendError) throw resendError;
      setPendingEmail(email);
      setMessage("A fresh confirmation email was sent. Use the newest message.");
    } catch (resendError: unknown) {
      setError(resendError instanceof Error ? resendError.message : "Unable to resend the confirmation email.");
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    setLoading(true);
    setError("");
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      setSignedInEmail(null);
      setMessage("You have signed out.");
    } catch (signOutError: unknown) {
      setError(signOutError instanceof Error ? signOutError.message : "Unable to sign out.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="account-page">
      <header className="account-header">
        <Link className="account-brand" href="/" aria-label="Padmaja Aqua home">
          <Image src="/images/padmaja-aqua-logo.png" alt="Padmaja Aqua Feeds & Needs" width={62} height={62} priority />
        </Link>
        <Link className="btn btn-light" href="/">Back to shop</Link>
      </header>

      <section className="account-card">
        <div className="kicker">PADMAJA AQUA ACCOUNT</div>
        <h1>{signedInEmail ? "Your account" : mode === "signin" ? "Welcome back" : "Create your account"}</h1>
        <p className="sub">Sign in to manage orders, addresses, and delivery updates.</p>

        {error && <div className="error" role="alert">{error}</div>}
        {message && <div className="notice" role="status">{message}</div>}

        {signedInEmail ? (
          <div className="account-signed-in">
            <p>Signed in as <strong>{signedInEmail}</strong></p>
            <Link className="btn btn-primary" href="/orders">View order history</Link>
            <button className="btn btn-outline" type="button" disabled={loading} onClick={signOut}>Sign out</button>
          </div>
        ) : (
          <>
            <div className="filters account-tabs" role="tablist" aria-label="Account action">
              <button className={"chip " + (mode === "signin" ? "active" : "")} type="button" role="tab" aria-selected={mode === "signin"} onClick={() => { setMode("signin"); setError(""); setMessage(""); }}>Sign in</button>
              <button className={"chip " + (mode === "signup" ? "active" : "")} type="button" role="tab" aria-selected={mode === "signup"} onClick={() => { setMode("signup"); setError(""); setMessage(""); }}>Create account</button>
            </div>

            <form onSubmit={submit}>
              {mode === "signup" && (
                <>
                  <div className="field">
                    <label htmlFor="account-name">Full name</label>
                    <input id="account-name" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="account-phone">Phone number</label>
                    <input id="account-phone" autoComplete="tel" inputMode="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} />
                  </div>
                </>
              )}
              <div className="field">
                <label htmlFor="account-email">Email address</label>
                <input id="account-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="account-password">Password</label>
                <input id="account-password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} />
              </div>
              <button className="btn btn-primary account-submit" type="submit" disabled={loading || !ready}>
                {loading ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
              </button>
              {mode === "signin" && pendingEmail && (
                <button className="btn btn-outline account-submit" type="button" disabled={loading} onClick={resendConfirmation}>
                  Resend confirmation email
                </button>
              )}
            </form>
          </>
        )}

        <div className="account-footer">
          <Link href="/orders">Order history</Link>
          <Link href="/track">Track a package</Link>
        </div>
      </section>
    </main>
  );
}
