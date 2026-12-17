import React from 'react'
import {
  ShieldCheck,
  Zap,
  DollarSign,
  BrainCircuit,
  CheckCircle2,
  XCircle,
  AlertOctagon,
  TrendingUp,
} from 'lucide-react'

function formatCurrency(val) {
  const num = Number(val || 0)
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export default function ReasoningPanel({
  kpis = {},
  proposedActions = [],
  reasoningTrace = [],
  coordinatorEnabled = true,
}) {
  const {
    conflicts_prevented = 0,
    ping_pong_events = 0,
    energy_saved_pct = 0,
    sla_breaches_avoided_usd = 0,
    sla_penalties_incurred_usd = 0,
    cluster_power_watts = 0,
    baseline_power_watts = 0,
  } = kpis

  return (
    <section className="flex flex-col h-full bg-white dark:bg-[#1E293B]/80 border border-slate-200 dark:border-slate-700/70 rounded-xl overflow-hidden shadow-sm dark:shadow-lg">
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-700/70 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
        <div className="flex items-center gap-2">
          <BrainCircuit className="w-4 h-4 text-[#0082F0]" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-800 dark:text-slate-200">
            Coordinator Agent &amp; Executive KPIs
          </h2>
        </div>
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
            coordinatorEnabled
              ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40'
              : 'bg-red-100 text-red-700 border-red-300 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/50 animate-pulse'
          }`}
        >
          {coordinatorEnabled ? 'ONTOLOGY GUARD ACTIVE' : 'BYPASS / PING-PONG'}
        </span>
      </div>

      {/* 3 Executive KPI Cards */}
      <div className="p-3 grid grid-cols-3 gap-2 border-b border-slate-200 dark:border-slate-700/70 bg-slate-50/70 dark:bg-slate-900/30">
        {/* KPI 1: Conflicts Prevented */}
        <div className="bg-white dark:bg-[#0B192C]/90 border border-slate-200 dark:border-slate-700/70 rounded-lg p-2.5 flex flex-col justify-between shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">
            <span>Conflicts Prevented</span>
            <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
          </div>
          <div className="text-xl font-bold font-mono text-emerald-600 dark:text-[#10B981] mt-1">
            {conflicts_prevented}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
            Ping-Pong:{' '}
            <span
              className={
                ping_pong_events > 0
                  ? 'text-red-600 dark:text-red-400 font-bold'
                  : 'text-slate-700 dark:text-slate-300'
              }
            >
              {ping_pong_events}
            </span>
          </div>
        </div>

        {/* KPI 2: Energy Saved % */}
        <div className="bg-white dark:bg-[#0B192C]/90 border border-slate-200 dark:border-slate-700/70 rounded-lg p-2.5 flex flex-col justify-between shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">
            <span>Energy Saved</span>
            <Zap className="w-3.5 h-3.5 text-[#F59E0B]" />
          </div>
          <div className="text-xl font-bold font-mono text-[#0082F0] dark:text-[#38BDF8] mt-1">
            {Number(energy_saved_pct).toFixed(1)}%
          </div>
          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            {(cluster_power_watts / 1000).toFixed(1)}kW / {(baseline_power_watts / 1000).toFixed(1)}kW
          </div>
        </div>

        {/* KPI 3: SLA Breaches Avoided $ */}
        <div className="bg-white dark:bg-[#0B192C]/90 border border-slate-200 dark:border-slate-700/70 rounded-lg p-2.5 flex flex-col justify-between shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">
            <span>SLA Avoided</span>
            <DollarSign className="w-3.5 h-3.5 text-[#10B981]" />
          </div>
          <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
            ${formatCurrency(sla_breaches_avoided_usd)}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            Incurred:{' '}
            <span
              className={
                sla_penalties_incurred_usd > 0
                  ? 'text-red-600 dark:text-red-400 font-bold'
                  : 'text-slate-700 dark:text-slate-300'
              }
            >
              ${formatCurrency(sla_penalties_incurred_usd)}
            </span>
          </div>
        </div>
      </div>

      {/* Live Utility Trade-Off Decisions */}
      <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-700/70 bg-slate-50/40 dark:bg-slate-900/20 max-h-[168px] overflow-y-auto">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 flex items-center justify-between">
          <span className="flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-[#0082F0]" />
            rApp Utility Trade-Offs (Current Tick)
          </span>
          <span className="font-mono text-slate-500">{proposedActions.length} proposals</span>
        </div>

        <div className="space-y-1">
          {proposedActions.map((act) => {
            const net = act.utility_breakdown?.net_utility_usd_per_min ?? 0
            const isApproved = act.decision === 'APPROVED'
            const isRejected = act.decision === 'REJECTED'

            return (
              <div
                key={act.id}
                className="flex items-center justify-between gap-2 text-[11px] bg-slate-50 dark:bg-[#0B192C]/75 border border-slate-200 dark:border-slate-700/60 rounded px-2 py-1"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {act.agent_name.replace('-rApp', '')}
                    </span>
                    <span className="text-slate-400">→</span>
                    <span className="font-mono text-[#0082F0] dark:text-sky-300 text-[10px]">
                      {act.action_type} ({act.target_cell_id}
                      {act.secondary_cell_id ? `→${act.secondary_cell_id}` : ''})
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      net >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {net >= 0 ? '+' : ''}${net}/m
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold flex items-center gap-0.5 border ${
                      isApproved
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40'
                        : isRejected
                        ? 'bg-red-100 text-red-700 border-red-300 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/40'
                        : 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40'
                    }`}
                  >
                    {isApproved && <CheckCircle2 className="w-2.5 h-2.5" />}
                    {isRejected && <XCircle className="w-2.5 h-2.5" />}
                    {!isApproved && !isRejected && <AlertOctagon className="w-2.5 h-2.5" />}
                    {isApproved ? 'APPROVED' : isRejected ? 'REJECTED' : 'UNCOORD'}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Reasoning Trace Stream */}
      <div className="flex-1 min-h-0 flex flex-col p-3">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
          Coordinator Reasoning Trace
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
          {reasoningTrace.map((entry) => {
            const sev = entry.severity
            const borderColor =
              entry.mode === 'PING_PONG' && sev !== 'INFO'
                ? 'border-l-[#EF4444] bg-red-50/80 dark:bg-red-950/25'
                : sev === 'RESOLVED'
                ? 'border-l-[#F59E0B] bg-amber-50/80 dark:bg-amber-950/20'
                : sev === 'OPTIMAL'
                ? 'border-l-[#10B981] bg-emerald-50/70 dark:bg-emerald-950/20'
                : 'border-l-[#0082F0] bg-slate-50 dark:bg-slate-900/60'

            const badgeClass =
              entry.mode === 'PING_PONG' && sev !== 'INFO'
                ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
                : sev === 'RESOLVED'
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                : sev === 'OPTIMAL'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                : 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300'

            return (
              <div
                key={entry.id}
                className={`rounded-r-lg border border-slate-200 dark:border-slate-700/60 border-l-4 p-2 text-[11px] ${borderColor}`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${badgeClass}`}>
                      {entry.mode === 'PING_PONG' ? 'PING-PONG' : sev}
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300 text-[10px]">
                      {entry.agent}
                    </span>
                  </div>
                  <span className="font-mono text-[9px] text-slate-500">
                    Tick #{entry.tick}
                  </span>
                </div>

                <p className="text-slate-800 dark:text-slate-200 leading-snug">{entry.message}</p>

                {entry.math_summary && (
                  <div className="mt-1 px-1.5 py-0.5 rounded bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 font-mono text-[10px] text-slate-700 dark:text-slate-300">
                    {entry.math_summary}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
