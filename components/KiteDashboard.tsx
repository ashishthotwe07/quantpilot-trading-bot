"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, ArrowDownToLine, ArrowUpRight, ExternalLink, LockKeyhole, LogOut, RefreshCw, ShieldCheck, Wifi, WifiOff } from "lucide-react";

type Session = { connected: boolean; profile?: { user_name?: string; user_id?: string; email?: string }; error?: string };
type Quote = { last_price?: number; ohlc?: { close?: number }; net_change?: number; instrument_token?: number };
const watch = ["NSE:RELIANCE", "NSE:TCS", "NSE:INFY", "NSE:HDFCBANK", "NSE:ICICIBANK", "NSE:SBIN"];

export default function KiteDashboard() {
  const [session, setSession] = useState<Session>({ connected: false });
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});
  const [portfolio, setPortfolio] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [symbol, setSymbol] = useState("INFY");
  const [quantity, setQuantity] = useState("1");
  const [price, setPrice] = useState("");
  const [confirmLive, setConfirmLive] = useState(false);
  const [orderMessage, setOrderMessage] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const s = await fetch("/api/kite/session", { cache: "no-store" });
      const sd = await s.json(); setSession(sd);
      if (!sd.connected) { setPortfolio(null); setQuotes({}); return; }
      const [p, q] = await Promise.all([
        fetch("/api/kite/portfolio", { cache: "no-store" }),
        fetch("/api/kite/market?" + watch.map(x => "i=" + encodeURIComponent(x)).join("&"), { cache: "no-store" })
      ]);
      const pd = await p.json(), qd = await q.json();
      if (!p.ok) throw new Error(pd.error || "Portfolio request failed.");
      if (!q.ok) throw new Error(qd.message || qd.error || "Quote request failed.");
      setPortfolio(pd); setQuotes(qd.data || {});
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to refresh Kite data."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("kite_error")) setError("Zerodha login did not complete. Check your Kite app redirect URL and credentials.");
    if (params.has("kite_connected")) window.history.replaceState({}, "", "/");
    void refresh();
  }, [refresh]);

  async function disconnect() {
    await fetch("/api/kite/session", { method: "DELETE" });
    setSession({ connected: false }); setPortfolio(null); setQuotes({});
  }

  async function submitOrder() {
    setOrderMessage("Submitting guarded limit order…");
    try {
      const response = await fetch("/api/kite/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ side, symbol: symbol.trim().toUpperCase(), quantity: Number(quantity), price: Number(price), confirmLive, idempotencyKey: crypto.randomUUID().replaceAll("-", "") })
      });
      const data = await response.json();
      setOrderMessage(data.accepted ? `Submitted to Zerodha. Order ID: ${data.orderId}. Check final status in Kite.` : (data.error || "Order was not accepted."));
      if (data.accepted) { setConfirmLive(false); await refresh(); }
    } catch { setOrderMessage("Could not reach the order service. Verify its health and configuration."); }
  }

  const holdings = portfolio?.holdings || [];
  const positions = portfolio?.positions?.net || [];
  const orders = portfolio?.orders || [];

  return <main className="min-h-screen bg-[#070d17] text-slate-100">
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#080d18]/95 px-5 py-4 backdrop-blur-xl md:px-8">
      <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-teal-300 font-black text-slate-950">Q</div><div><div className="font-semibold tracking-wide">QuantPilot</div><div className="text-[10px] uppercase tracking-[.2em] text-slate-500">Zerodha trading terminal</div></div></div>
      <div className="flex items-center gap-2">
        <span className={`flex items-center gap-2 rounded-full border px-3 py-2 text-xs ${session.connected ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-200" : "border-amber-400/20 bg-amber-400/10 text-amber-200"}`}>{session.connected ? <Wifi size={14}/> : <WifiOff size={14}/>} {session.connected ? "Kite connected" : "Not connected"}</span>
        <button onClick={refresh} className="rounded-xl border border-white/10 p-2 text-slate-300" title="Refresh"><RefreshCw size={16}/></button>
        {session.connected && <button onClick={disconnect} className="rounded-xl border border-white/10 p-2 text-slate-300" title="Disconnect"><LogOut size={16}/></button>}
      </div>
    </header>

    <div className="mx-auto max-w-7xl space-y-6 px-5 py-8 md:px-8">
      <section className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em] text-teal-300"><Activity size={14}/> Live brokerage workspace</div><h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Indian equities<span className="text-teal-300">.</span></h1><p className="mt-2 max-w-2xl text-sm text-slate-400">Real Zerodha account data and guarded order routing. No sample prices or simulated balances are displayed.</p></div>
        {!session.connected && <a href="/api/kite/login" className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-300 px-5 py-3 text-sm font-semibold text-slate-950">Connect Zerodha <ExternalLink size={15}/></a>}
      </section>

      <div className="rounded-2xl border border-amber-300/20 bg-amber-300/[.06] p-4 text-sm leading-6 text-amber-100/90"><div className="flex items-center gap-2 font-semibold"><ShieldCheck size={17}/> Live execution safety gate</div><p className="mt-1 text-xs text-amber-100/70">The broker connection and read-only data are separate from live order execution. Orders remain disabled until a registered static-IP executor is configured and reviewed. Automated strategy execution is not armed.</p></div>

      {error && <div className="rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-200">{error}</div>}
      {loading && <div className="text-sm text-slate-400">Refreshing your Zerodha account…</div>}

      {session.connected ? <>
        <section className="grid gap-4 sm:grid-cols-3">
          <Metric label="Zerodha account" value={session.profile?.user_name || session.profile?.user_id || "Connected"} foot={session.profile?.user_id || "Authenticated Kite session"}/>
          <Metric label="Holdings count" value={String(holdings.length)} foot="Fetched from Kite Connect"/>
          <Metric label="Today's orders" value={String(orders.length)} foot="Broker order book"/>
        </section>
        <section className="grid gap-5 xl:grid-cols-[1.4fr_.8fr]">
          <div className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
            <div className="flex items-center justify-between"><div><h2 className="font-semibold">Live market watch</h2><p className="mt-1 text-xs text-slate-500">Kite quote API · NSE instruments</p></div><span className="text-[10px] text-emerald-300">BROKER DATA</span></div>
            <div className="mt-4 divide-y divide-white/[.06]">{watch.map(key => { const q = quotes[key]; const change = q?.net_change ?? (q?.last_price && q?.ohlc?.close ? q.last_price-q.ohlc.close : null); return <div key={key} className="flex items-center justify-between py-3"><div className="text-sm font-medium">{key.replace("NSE:","")}</div><div className="text-right"><div className="text-sm tabular-nums">{q ? "₹"+Number(q.last_price).toLocaleString("en-IN",{maximumFractionDigits:2}) : "—"}</div><div className={`text-[11px] ${change === null ? "text-slate-500" : change >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{change === null ? "No quote" : (change>=0?"+":"")+Number(change).toFixed(2)}</div></div></div>; })}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
            <div className="flex items-center gap-2 font-semibold"><LockKeyhole size={16} className="text-amber-300"/> Guarded limit order</div>
            <p className="mt-1 text-xs text-slate-500">NSE cash equity · CNC delivery</p>
            <div className="mt-4 grid grid-cols-2 gap-2"><button onClick={()=>setSide("BUY")} className={`rounded-lg py-2 text-xs font-semibold ${side==="BUY"?"bg-emerald-300 text-slate-950":"bg-white/5 text-slate-400"}`}>BUY</button><button onClick={()=>setSide("SELL")} className={`rounded-lg py-2 text-xs font-semibold ${side==="SELL"?"bg-rose-300 text-slate-950":"bg-white/5 text-slate-400"}`}>SELL</button></div>
            <label className="mt-4 block text-xs text-slate-400">NSE symbol</label><input value={symbol} onChange={e=>setSymbol(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none" placeholder="INFY"/>
            <label className="mt-3 block text-xs text-slate-400">Quantity (whole shares)</label><input value={quantity} onChange={e=>setQuantity(e.target.value)} type="number" min="1" step="1" className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none"/>
            <label className="mt-3 block text-xs text-slate-400">Limit price (₹)</label><input value={price} onChange={e=>setPrice(e.target.value)} type="number" min="0.05" step="0.05" className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none"/>
            <label className="mt-4 flex items-start gap-2 text-xs leading-5 text-amber-100/80"><input type="checkbox" checked={confirmLive} onChange={e=>setConfirmLive(e.target.checked)} className="mt-1"/> I understand this submits a real-money {side} limit order to my Zerodha account if live execution is enabled.</label>
            <button disabled={!confirmLive || !symbol.trim() || Number(quantity)<1 || !Number.isInteger(Number(quantity)) || Number(price)<=0} onClick={submitOrder} className="mt-4 w-full rounded-xl bg-teal-300 py-3 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">Submit live limit order</button>
            {orderMessage && <p className="mt-3 rounded-lg bg-white/[.04] p-3 text-xs leading-5 text-slate-300">{orderMessage}</p>}
            <p className="mt-3 text-[10px] leading-4 text-slate-600">Executor-side allowlist, order value cap, daily order cap and daily loss lock are enforced separately.</p>
          </div>
        </section>
        <section className="grid gap-5 lg:grid-cols-2">
          <DataTable title="Holdings" columns={["Symbol","Quantity","Avg. price","Last price","P&L"]} rows={holdings.slice(0,30).map((x:any)=>[x.tradingsymbol,x.quantity,x.average_price!=null?"₹"+Number(x.average_price).toFixed(2):"—",x.last_price!=null?"₹"+Number(x.last_price).toFixed(2):"—",x.pnl!=null?"₹"+Number(x.pnl).toFixed(2):"—"])}/>
          <DataTable title="Net positions" columns={["Symbol","Qty","Avg. price","P&L"]} rows={positions.slice(0,30).map((x:any)=>[x.tradingsymbol,x.quantity,x.average_price!=null?"₹"+Number(x.average_price).toFixed(2):"—",x.pnl!=null?"₹"+Number(x.pnl).toFixed(2):"—"])}/>
        </section>
        <section className="rounded-2xl border border-white/10 bg-white/[.025] p-5"><h2 className="font-semibold">Recent broker orders</h2><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[600px] text-left text-xs"><thead className="text-slate-500"><tr>{["Time","Symbol","Side","Qty","Type","Status"].map(x=><th key={x} className="pb-3 pr-4 font-medium">{x}</th>)}</tr></thead><tbody>{orders.slice(-12).reverse().map((o:any)=><tr key={o.order_id} className="border-t border-white/[.06]"><td className="py-3 pr-4">{o.order_timestamp || o.exchange_timestamp || "—"}</td><td className="pr-4">{o.tradingsymbol}</td><td className={`pr-4 ${o.transaction_type==="BUY"?"text-emerald-300":"text-rose-300"}`}>{o.transaction_type}</td><td className="pr-4">{o.quantity}</td><td className="pr-4">{o.order_type}</td><td className="pr-4">{o.status}</td></tr>)}</tbody></table>{orders.length===0&&<p className="py-5 text-xs text-slate-500">No orders returned by Kite.</p>}</div></section>
      </> : <section className="rounded-2xl border border-white/10 bg-white/[.025] p-8 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-teal-300/10 text-teal-200"><Wifi size={24}/></div><h2 className="mt-4 text-lg font-semibold">Connect your Zerodha account</h2><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-400">Sign in through the official Kite login. QuantPilot never asks for your Zerodha password, PIN or TOTP inside this app.</p><a href="/api/kite/login" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-300 px-5 py-3 text-sm font-semibold text-slate-950">Continue to Kite login <ExternalLink size={15}/></a></section>}

      <section className="rounded-2xl border border-sky-300/15 bg-sky-300/[.04] p-5"><div className="flex items-center gap-2 font-semibold text-sky-100"><ShieldCheck size={17}/> Automated strategy engine: not armed</div><p className="mt-2 text-xs leading-5 text-slate-400">Broker connectivity is the first layer, not a trading edge. No strategy has been selected, backtested or approved, so QuantPilot will not autonomously generate or place trades. The executor also requires a registered static IP and server-side risk limits.</p></section>
      <footer className="border-t border-white/10 pt-5 text-[10px] leading-5 text-slate-600">QuantPilot · Zerodha Kite Connect integration · Trading involves risk of loss. Verify order status in Kite; API acceptance is not a fill guarantee.</footer>
    </div>
  </main>;
}

function Metric({label,value,foot}: {label:string;value:string;foot:string}) { return <div className="rounded-2xl border border-white/10 bg-white/[.025] p-5"><div className="text-xs text-slate-500">{label}</div><div className="mt-3 text-xl font-semibold">{value}</div><div className="mt-2 text-[10px] text-slate-500">{foot}</div></div>; }
function DataTable({title,columns,rows}: {title:string;columns:string[];rows:string[][]}) { return <div className="rounded-2xl border border-white/10 bg-white/[.025] p-5"><h2 className="font-semibold">{title}</h2><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[440px] text-left text-xs"><thead className="text-slate-500"><tr>{columns.map(c=><th key={c} className="pb-3 pr-3 font-medium">{c}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i} className="border-t border-white/[.06]">{r.map((v,j)=><td key={j} className="py-3 pr-3">{v}</td>)}</tr>)}</tbody></table>{!rows.length&&<p className="py-5 text-xs text-slate-500">No records.</p>}</div></div>; }
