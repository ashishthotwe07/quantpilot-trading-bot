"use client";
import { Activity, BarChart3, Bot, BriefcaseBusiness, CircleHelp, Command, LayoutDashboard, Settings2, ShieldCheck, Wallet } from "lucide-react";
const links = [
  { name:"Overview", icon:LayoutDashboard, active:true },
  { name:"Markets", icon:BarChart3 }, { name:"Strategies", icon:Bot },
  { name:"Portfolio", icon:Wallet }, { name:"Activity", icon:Activity },
  { name:"Risk controls", icon:ShieldCheck }
];
export default function Sidebar() {
  return <aside className="hidden xl:flex w-[248px] shrink-0 flex-col border-r border-white/[.07] bg-[#0a111e] px-5 py-6">
    <div className="flex items-center gap-3 px-2"><div className="grid h-10 w-10 place-items-center rounded-xl bg-teal-300 text-slate-950"><Command size={21}/></div><div><div className="font-semibold tracking-wide">quantpilot</div><div className="text-[10px] uppercase tracking-[.22em] text-slate-500">Trading intelligence</div></div></div>
    <div className="mt-12 px-3 text-[10px] font-semibold uppercase tracking-[.2em] text-slate-600">Workspace</div>
    <nav className="mt-3 space-y-1">{links.map(({name,icon:Icon,active})=><div key={name} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm ${active?"bg-teal-300/10 text-teal-200":"text-slate-400 hover:bg-white/[.04] hover:text-white"}`}><Icon size={17}/>{name}{name==="Risk controls"&&<span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-400"/>}</div>)}</nav>
    <div className="mt-auto rounded-2xl border border-white/[.08] bg-white/[.025] p-4"><div className="flex items-center gap-2 text-sm font-medium"><CircleHelp size={16} className="text-teal-300"/> Need a hand?</div><p className="mt-2 text-xs leading-5 text-slate-500">Review the setup guide before connecting a brokerage account.</p><a href="https://nextjs.org/docs" target="_blank" className="mt-3 inline-block text-xs text-teal-300">Developer docs ↗</a></div>
    <div className="mt-5 flex items-center gap-3 border-t border-white/[.07] pt-5"><div className="grid h-9 w-9 place-items-center rounded-full bg-indigo-400/20 text-xs font-semibold text-indigo-200">QT</div><div className="min-w-0"><div className="text-xs font-medium">Demo workspace</div><div className="text-[11px] text-slate-500">Local environment</div></div><Settings2 size={16} className="ml-auto text-slate-500"/></div>
  </aside>;
}