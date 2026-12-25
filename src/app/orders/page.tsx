"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { CustomerOrder } from "@/lib/orders";
import { getDemoDelivery } from "@/lib/demo-delivery";
import { supabase } from "@/lib/supabase";

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function formatAmount(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadOrders() {
      if (!supabase) {
        setError("Order history is unavailable because the account service is not configured.");
        return;
      }
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session) {
        setSignedIn(false);
        return;
      }
      setSignedIn(true);
      const { data, error: queryError } = await supabase
        .from("orders")
        .select("id,order_number,status,created_at,total,payment_status,payment_method,order_items(id)")
        .order("created_at", { ascending: false })
        .returns<CustomerOrder[]>();
      if (queryError) throw queryError;
      if (active) setOrders(data ?? []);
    }

    void loadOrders().catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load order history.");
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!orders.length) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [orders.length]);

  return (
    <main className="store-page">
      <header className="store-page-header">
        <Link className="store-page-brand" href="/" aria-label="Padmaja Aqua home">
          <Image src="/images/padmaja-aqua-logo.png" alt="Padmaja Aqua Feeds & Needs" width={62} height={62} priority />
        </Link>
        <nav aria-label="Account navigation">
          <Link href="/">Shop</Link>
          <Link href="/orders" aria-current="page">Order history</Link>
          <Link href="/track">Track package</Link>
        </nav>
      </header>

      <section className="section order-page">
        <div className="shell">
          <div className="kicker">YOUR ACCOUNT</div>
          <h1>Order history</h1>
          <p className="sub">Review your orders and open a package timeline for any order.</p>
          <div className="notice demo-delivery-note">Demo tracking only: delivery status progresses to Delivered one minute after an order is placed. It does not change the saved order status.</div>

          {error && <div className="error order-message" role="alert">{error}</div>}
          {loading ? (
            <div className="empty" role="status">Loading your orders…</div>
          ) : !supabase ? (
            <div className="order-empty">
              <p>Account services are not configured for this environment, so orders cannot be loaded.</p>
            </div>
          ) : signedIn === false ? (
            <div className="order-empty">
              <p>Sign in to view your order history.</p>
              <Link className="btn btn-primary" href="/account">Sign in or create an account</Link>
            </div>
          ) : error ? (
            <div className="order-empty">
              <p>We couldn’t load your orders. Refresh the page to try again.</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="order-empty">
              <p>No orders yet. Your completed checkouts will appear here.</p>
              <Link className="btn btn-primary" href="/">Browse the catalogue</Link>
            </div>
          ) : (
            <div className="order-list">
              {orders.map((order) => {
                const delivery = getDemoDelivery(order.status, order.created_at, now);
                return (
                  <article className="order-history-card" key={order.id}>
                    <div className="order-history-top">
                      <div>
                        <div className="kicker">ORDER {order.order_number}</div>
                        <p className="order-date">Placed {formatDate(order.created_at)}</p>
                      </div>
                      <span className="status">{delivery.status.replaceAll("_", " ")}</span>
                    </div>
                    <div className="order-summary">
                      <span><strong>{formatAmount(order.total)}</strong> total</span>
                      <span>{order.order_items?.length ?? 0} {order.order_items?.length === 1 ? "item" : "items"}</span>
                      <span>{order.payment_method || "Payment method unavailable"}</span>
                    </div>
                    <div className="order-history-bottom">
                      <span>Payment: {order.payment_status || "status unavailable"}</span>
                      <Link className="btn btn-primary" href={`/track?order=${encodeURIComponent(order.order_number)}`}>Track package</Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
