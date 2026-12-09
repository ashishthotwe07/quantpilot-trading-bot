"use client";

import { useCallback, useEffect, useState } from "react";

type Status = {
  connected: boolean;
  broker: string;
  marketData: string;
  execution: string;
  reason: string;
  user?: { userId: string; userName: string };
};
type Quote = {
  instrument: string; lastPrice: number; open?: number; high?: number; low?: number;
  previousClose?: number; volume?: number; change?: number | null; timestamp?: string | null;
};

const WATCHLIST = ["NIFTY 50", "RELIANCE", "HDFCBANK", "ICICIBANK", "INFY", "TCS"];

export default function Home() {
  const [status, setStatus] = useState<Status | null>(null);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const s = await fetch("/api/status", { cache: "no-store" }).then(r => r.json());
      setStatus(s);
      if (!s.connected) { setQuotes([]); return; }
      const params = new URLSearchParams();
      for (const symbol of WATCHLIST.filter(s => s !== "NIFTY 50")) params.append("symbol", symbol);
      const q = await fetch(`/api/market/quotes?${params}`, { cache: "no-store" }).then(r => r.json());
      if (!Array.isArray(q.data)) throw new Error(q.error || "No live quote data returned.");
      setQuotes(q.data);
      if (q.error) setError(q.error);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load broker data.");
      setQuotes([]);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand"><div className="brandMark">Q</div><div><strong>QUANTPILOT</strong><span>PERSONAL ALGO TERMINAL</span></div></div>
        <div className="topRight"><span className="mode">LIVE DATA · BROKER CONNECTED ONLY</span><div className="actions"><a className="login" href="/api/kite/login">Connect Zerodha</a><button onClick={refresh} disabled={loading}>{loading ? "Refreshing…" : "Refresh data"}</button></div></div>
      </header>

      <section className="hero">
        <div><p className="eyebrow">NSE · INTRADAY · ZERODHA KITE</p><h1>Trading command centre</h1><p className="sub">Real broker connectivity. No sample prices, simulated balances or fabricated trades.</p></div>
        <div className="session"><span className={status?.connected ? "dot on" : "dot"}></span><div><b>{status?.connected ? "Kite account verified" : "Broker not connected"}</b><small>{status?.user ? status.user.userName + " · " + status.user.userId : "Waiting for valid Kite credentials"}</small></div></div>
      </section>

      <section className="statusGrid">
        <article className="panel"><label>BROKER CONNECTION</label><strong className={status?.connected ? "green" : "amber"}>{status?.connected ? "CONNECTED" : "NOT CONNECTED"}</strong><small>{status?.broker || "Checking…"}</small></article>
        <article className="panel"><label>MARKET DATA</label><strong>{status?.connected ? "KITE API" : "UNAVAILABLE"}</strong><small>Quotes fetched directly from Zerodha</small></article>
        <article className="panel"><label>ORDER EXECUTION</label><strong className="amber">DISABLED</strong><small>Safety lock · not enabled in this build</small></article>
        <article className="panel"><label>STRATEGY ENGINE</label><strong>NOT ARMED</strong><small>Requires verified historical tests and risk controls</small></article>
      </section>

      <section className="contentGrid">
        <article className="panel quotes">
          <div className="sectionHead"><div><label>MARKET WATCH</label><h2>Live NSE quotes</h2></div><span className="source">SOURCE: ZERODHA KITE</span></div>
          {error && <div className="error">{error}</div>}
          {!status?.connected ? <div className="empty"><b>No market data displayed</b><p>Connect a valid Kite account by configuring server-side credentials. QuantPilot will not fill this table with fake prices.</p></div> :
            quotes.length === 0 ? <div className="empty">{loading ? "Fetching real quotes…" : "No quote records returned by broker."}</div> :
            <div className="tableWrap"><table><thead><tr><th>INSTRUMENT</th><th>LAST PRICE</th><th>CHANGE</th><th>OPEN</th><th>HIGH</th><th>LOW</th><th>VOLUME</th></tr></thead><tbody>{quotes.map(q => <tr key={q.instrument}><td>{q.instrument}</td><td>₹{Number(q.lastPrice).toLocaleString("en-IN",{minimumFractionDigits:2})}</td><td className={(q.change ?? 0) >= 0 ? "green" : "red"}>{q.change == null ? "—" : `${q.change > 0 ? "+" : ""}${q.change}%`}</td><td>{q.open ?? "—"}</td><td>{q.high ?? "—"}</td><td>{q.low ?? "—"}</td><td>{q.volume?.toLocaleString("en-IN") ?? "—"}</td></tr>)}</tbody></table></div>}
        </article>
        <aside className="panel sidePanel"><label>SYSTEM STATUS</label><h2>Execution safeguards</h2><ul><li><span className="pill off">LOCKED</span> Live order routing</li><li><span className="pill off">PENDING</span> Intraday MIS order validation</li><li><span className="pill off">PENDING</span> Persistent trade journal</li><li><span className="pill off">PENDING</span> Position reconciliation</li><li><span className="pill off">PENDING</span> Stop-loss and square-off manager</li><li><span className="pill off">PENDING</span> Emergency kill switch</li></ul><div className="notice">{status?.reason || "Checking Kite connection…"}</div></aside>
      </section>
      <footer>QUANTPILOT V2 · PERSONAL ACCOUNT · REAL DATA ONLY · LIVE EXECUTION LOCKED</footer>
    </main>
  );
}