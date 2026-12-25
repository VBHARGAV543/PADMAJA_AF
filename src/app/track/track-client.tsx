"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { CustomerOrder } from "@/lib/orders";
import { getDemoDelivery } from "@/lib/demo-delivery";
import { supabase } from "@/lib/supabase";

type TrackClientProps = { initialOrderNumber: string };

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function formatAmount(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

export default function TrackClient({ initialOrderNumber }: TrackClientProps) {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [ready, setReady] = useState(!supabase);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(supabase ? "" : "Package tracking is unavailable because the account service is not configured.");
  const [now, setNow] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      if (!supabase) return;
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (active) setUserId(data.session?.user.id ?? null);
    }
    void loadSession().catch((sessionError: unknown) => {
      if (active) setError(sessionError instanceof Error ? sessionError.message : "Unable to check your account session.");
    }).finally(() => {
      if (active) setReady(true);
    });
    return () => { active = false; };
  }, []);

  const loadOrder = useCallback(async (number: string) => {
    if (!supabase || !userId) {
      setError("Sign in to track packages belonging to your account.");
      return;
    }
    const cleanedNumber = number.trim();
    if (!cleanedNumber) {
      setError("Enter an order number to continue.");
      return;
    }

    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const { data, error: queryError } = await supabase
        .from("orders")
        .select("id,order_number,status,created_at,total,payment_status,payment_method")
        .eq("order_number", cleanedNumber)
        .maybeSingle<CustomerOrder>();
      if (queryError) throw queryError;
      if (!data) {
        setError("No matching order was found for this account.");
        return;
      }
      setOrder(data);
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load package tracking.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!order) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [order]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void loadOrder(orderNumber);
  }

  const delivery = order ? getDemoDelivery(order.status, order.created_at, now) : null;

  return (
    <main className="store-page">
      <header className="store-page-header">
        <Link className="store-page-brand" href="/" aria-label="Padmaja Aqua home">
          <Image src="/images/padmaja-aqua-logo.png" alt="Padmaja Aqua Feeds & Needs" width={62} height={62} priority />
        </Link>
        <nav aria-label="Account navigation">
          <Link href="/">Shop</Link>
          <Link href="/orders">Order history</Link>
          <Link href="/track" aria-current="page">Track package</Link>
        </nav>
      </header>

      <section className="section order-page">
        <div className="shell">
          <div className="kicker">PACKAGE UPDATES</div>
          <h1>Track your package</h1>
          <p className="sub">Enter the order number from your order history to view its delivery timeline.</p>

          <form className="track-form" onSubmit={submit}>
            <label htmlFor="track-order-number">Order number</label>
            <div className="track-form-row">
              <input id="track-order-number" value={orderNumber} onChange={(event) => setOrderNumber(event.target.value)} placeholder="e.g. PA-123456" required />
              <button className="btn btn-primary" type="submit" disabled={loading || !ready}>{loading ? "Looking up…" : "Track order"}</button>
            </div>
          </form>

          <div className="notice demo-delivery-note">Demo tracking only: the timeline reaches Delivered one minute after order placement. This is a display simulation and does not update the saved order.</div>
          {(error || (initialOrderNumber && ready && !userId && supabase ? "Sign in to track packages belonging to your account." : "")) && <div className="error order-message" role="alert">{error || "Sign in to track packages belonging to your account."}</div>}
          {!userId && ready && supabase && <Link className="btn btn-outline track-signin" href="/account">Sign in to your account</Link>}

          {order && delivery && (
            <article className="tracking-card">
              <div className="order-history-top">
                <div>
                  <div className="kicker">ORDER {order.order_number}</div>
                  <p className="order-date">Placed {formatDate(order.created_at)}</p>
                </div>
                <span className="status">{delivery.status.replaceAll("_", " ")}</span>
              </div>
              <div className="order-summary">
                <span><strong>{formatAmount(order.total)}</strong> total</span>
                <span>Payment: {order.payment_status || "status unavailable"}</span>
              </div>
              {order.status === "cancelled" && <div className="error order-message">This order was cancelled. Demo delivery updates do not apply.</div>}
              <ol className="tracking-timeline">
                {delivery.stages.map((stage, index) => (
                  <li className={stage.complete ? "complete" : ""} key={stage.status}>
                    <span className="timeline-marker">{stage.complete ? "✓" : index + 1}</span>
                    <div className="timeline-copy">
                      <strong>{stage.label}</strong>
                      <span>{stage.complete ? formatDate(new Date(Date.parse(order.created_at) + stage.elapsedMs).toISOString()) : "Upcoming"}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </article>
          )}

          <div className="order-page-links">
            <Link href="/orders">View order history</Link>
            <Link href="/">Continue shopping</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
