import React, { useEffect, useState } from 'react'
import {
  X,
  Table2,
  Blocks,
  GitFork,
  BrainCircuit,
  ArrowRight,
  AlertTriangle,
  ShieldCheck,
  FileCode2,
  ChevronRight,
  Sparkles,
} from 'lucide-react'

const STAGES = [
  {
    id: 'raw',
    step: '01',
    title: 'Raw Tables',
    subtitle: 'Disconnected Operational Silos',
    icon: Table2,
    border: 'border-slate-500 dark:border-slate-400/70',
    badgeBg: 'bg-slate-200 text-slate-800 dark:bg-slate-700/70 dark:text-slate-100',
  },
  {
    id: 'semantic',
    step: '02',
    title: 'Semantic Model',
    subtitle: 'Shared Business & TMF921 Meaning',
    icon: Blocks,
    border: 'border-[#0082F0]',
    badgeBg: 'bg-sky-100 text-sky-800 dark:bg-[#0082F0]/25 dark:text-sky-200',
  },
  {
    id: 'kg',
    step: '03',
    title: 'Knowledge Graph',
    subtitle: 'Live Connected Context & Ripple Effects',
    icon: GitFork,
    border: 'border-amber-500 dark:border-amber-400/80',
    badgeBg: 'bg-amber-100 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200',
  },
  {
    id: 'ontology',
    step: '04',
    title: 'Formal Ontology',
    subtitle: 'Automated Reasoning & Conflict Guardrails',
    icon: BrainCircuit,
    border: 'border-emerald-500 dark:border-emerald-400/80',
    badgeBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200',
  },
]

export default function BusinessExplainerModal({
  open,
  onClose,
  apiBase,
  telemetry,
}) {
  const [activeStage, setActiveStage] = useState('raw')
  const [ttlText, setTtlText] = useState('')
  const [showTtl, setShowTtl] = useState(false)

  useEffect(() => {
    if (!open || !showTtl || ttlText) return
    fetch(`${apiBase}/api/ontology/schema`)
      .then((r) => (r.ok ? r.text() : ''))
      .then((txt) => setTtlText(txt))
      .catch(() => {})
  }, [open, showTtl, ttlText, apiBase])

  if (!open) return null

  const cells = telemetry?.cells || []
  const sampleCells = cells.slice(0, 5)
  const conflicts = telemetry?.conflicts || []
  const kpis = telemetry?.kpis || {}

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-[95vw] max-w-[1320px] h-[90vh] flex flex-col bg-white dark:bg-[#0F223D] border border-slate-300 dark:border-slate-600/80 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-[#0B192C] border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#0082F0]/15 dark:bg-[#0082F0]/20 border border-[#0082F0]/50 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6 text-[#0082F0]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                Executive Architecture Guide: From Raw Tables to Autonomous Ontology
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                How Ericsson SMO turns siloed 5G telemetry into conflict-free, SLA-safe autonomous decisions
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-200/70 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white border border-slate-300 dark:border-slate-700"
            title="Close guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4-Stage Progression Stepper */}
        <div className="px-6 py-4 bg-slate-100/80 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700/70 grid grid-cols-1 sm:grid-cols-4 gap-3">
          {STAGES.map((stage, idx) => {
            const Icon = stage.icon
            const isActive = activeStage === stage.id
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setActiveStage(stage.id)}
                className={`relative text-left p-3.5 rounded-xl border-2 transition-all flex items-start gap-3 ${
                  isActive
                    ? `bg-white dark:bg-[#1E293B] ${stage.border} shadow-md`
                    : 'bg-slate-50 dark:bg-[#0B192C]/65 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                }`}
              >
                <div className={`p-2 rounded-lg ${stage.badgeBg} shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    STAGE {stage.step}
                  </div>
                  <div
                    className={`text-base font-bold ${
                      isActive ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {stage.title}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 leading-snug mt-0.5">
                    {stage.subtitle}
                  </div>
                </div>
                {idx < STAGES.length - 1 && (
                  <ChevronRight className="hidden sm:block w-5 h-5 text-slate-400 dark:text-slate-500 absolute -right-4 top-1/2 -translate-y-1/2 z-10" />
                )}
              </button>
            )
          })}
        </div>

        {/* Stage Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-slate-50 dark:bg-[#0B192C]/75">
          {/* STAGE 1: RAW TABLES */}
          {activeStage === 'raw' && (
            <div className="space-y-5">
              <div className="p-4 sm:p-5 rounded-xl bg-amber-50 dark:bg-slate-800/75 border border-amber-300 dark:border-slate-700 flex items-start gap-3.5">
                <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="text-[15px] leading-relaxed text-slate-800 dark:text-slate-100">
                  <span className="font-bold text-slate-950 dark:text-white">Business Explanation: </span>
                  Raw database tables store isolated rows and numbers (PRB %, Watts, Contract IDs) without any understanding of how they depend on each other. An Energy-Saving rApp reading only the <code className="text-[#0082F0] dark:text-sky-300 font-mono font-semibold">cell_telemetry</code> table sees <span className="font-mono text-amber-700 dark:text-amber-300 font-semibold">CELL-04 = 31% PRB</span> and assumes it is safe to shut down—completely blind to the fact that it powers Metro General Hospital&apos;s Emergency Room.
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white dark:bg-[#1E293B]/85 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
                  <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-900/85 border-b border-slate-200 dark:border-slate-700 text-sm font-mono font-bold text-slate-800 dark:text-slate-200">
                    Table A: ran_cell_telemetry (Live Snapshot)
                  </div>
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 font-mono text-xs">
                      <tr>
                        <th className="px-4 py-2.5">cell_id</th>
                        <th className="px-4 py-2.5">prb_pct</th>
                        <th className="px-4 py-2.5">sinr_db</th>
                        <th className="px-4 py-2.5">watts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
                      {sampleCells.map((c) => (
                        <tr
                          key={c.id}
                          className={
                            c.id === 'CELL-04'
                              ? 'bg-red-50 dark:bg-red-950/35 text-red-800 dark:text-red-200'
                              : 'text-slate-700 dark:text-slate-200'
                          }
                        >
                          <td className="px-4 py-2.5 font-bold">{c.id}</td>
                          <td className="px-4 py-2.5">{c.prb_load_pct}%</td>
                          <td className="px-4 py-2.5">{c.sinr_db}</td>
                          <td className="px-4 py-2.5">{Math.round(c.energy_watts)}W</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="bg-white dark:bg-[#1E293B]/85 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
                  <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-900/85 border-b border-slate-200 dark:border-slate-700 text-sm font-mono font-bold text-slate-800 dark:text-slate-200">
                    Table B: enterprise_sla_contracts (Separate Billing DB)
                  </div>
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 font-mono text-xs">
                      <tr>
                        <th className="px-4 py-2.5">slice_id</th>
                        <th className="px-4 py-2.5">customer</th>
                        <th className="px-4 py-2.5">latency_max</th>
                        <th className="px-4 py-2.5">penalty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono text-slate-700 dark:text-slate-200">
                      <tr className="bg-sky-50 dark:bg-sky-950/35 text-sky-900 dark:text-sky-200">
                        <td className="px-4 py-2.5 font-bold">SLICE-URLLC-HOSP</td>
                        <td className="px-4 py-2.5">Metro Hospital</td>
                        <td className="px-4 py-2.5">5.0 ms</td>
                        <td className="px-4 py-2.5 text-red-600 dark:text-red-300 font-bold">$1,200/m</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 font-bold">SLICE-EMBB-STADIUM</td>
                        <td className="px-4 py-2.5">Apex Arena</td>
                        <td className="px-4 py-2.5">15.0 ms</td>
                        <td className="px-4 py-2.5">$550/m</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 font-bold">SLICE-EMBB-DOWNTOWN</td>
                        <td className="px-4 py-2.5">FinCore</td>
                        <td className="px-4 py-2.5">20.0 ms</td>
                        <td className="px-4 py-2.5">$380/m</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 font-bold">SLICE-EMBB-RESIDENTIAL</td>
                        <td className="px-4 py-2.5">CityNet Home</td>
                        <td className="px-4 py-2.5">35.0 ms</td>
                        <td className="px-4 py-2.5">$60/m</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="text-sm text-slate-700 dark:text-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900/70 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <span>
                  <strong className="text-red-600 dark:text-red-400">Result without semantics:</strong> Ping-Pong mode — competing rApps overwrite each other every 2 seconds, causing SINR drops and SLA fines.
                </span>
                <button
                  type="button"
                  onClick={() => setActiveStage('semantic')}
                  className="px-4 py-2 rounded-lg bg-[#0082F0] hover:bg-sky-500 text-white text-sm font-semibold flex items-center gap-1.5 shrink-0"
                >
                  Next: Semantic Model <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 2: SEMANTIC MODEL */}
          {activeStage === 'semantic' && (
            <div className="space-y-5">
              <div className="p-4 sm:p-5 rounded-xl bg-sky-50 dark:bg-sky-950/35 border border-sky-300 dark:border-[#0082F0]/50 text-[15px] leading-relaxed text-slate-800 dark:text-slate-100">
                <span className="font-bold text-[#0082F0] dark:text-sky-300">Business Explanation: </span>
                A <strong>Semantic Model</strong> translates raw technical fields into shared business concepts using industry standards (<strong>TM Forum TMF921 Intents</strong> &amp; <strong>O-RAN R1</strong>). Every team—RF engineering, energy ops, and enterprise account managers—agrees on what a <em>Critical Slice</em>, a <em>TMF921 Intent</em>, and an <em>SLA Penalty</em> mean.
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-white dark:bg-[#1E293B]/85 border border-slate-200 dark:border-slate-700 space-y-2.5 shadow-sm">
                  <div className="text-base font-bold text-[#0082F0] dark:text-sky-300">
                    1. Network &amp; Location Concepts
                  </div>
                  <ul className="text-sm text-slate-700 dark:text-slate-200 space-y-2 leading-relaxed">
                    <li><strong className="text-slate-950 dark:text-white">CellSite:</strong> 5G sector with RF load, TX power, tilt &amp; Xn neighbors.</li>
                    <li><strong className="text-slate-950 dark:text-white">GeoZone:</strong> Business priority zone (Hospital Tier-1, Stadium, Downtown, Residential).</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-white dark:bg-[#1E293B]/85 border border-slate-200 dark:border-slate-700 space-y-2.5 shadow-sm">
                  <div className="text-base font-bold text-teal-700 dark:text-teal-300">
                    2. Commercial &amp; Intent Concepts
                  </div>
                  <ul className="text-sm text-slate-700 dark:text-slate-200 space-y-2 leading-relaxed">
                    <li><strong className="text-slate-950 dark:text-white">NetworkSlice &amp; Customer:</strong> Contractual QoS &amp; $/min financial exposure.</li>
                    <li><strong className="text-slate-950 dark:text-white">TMF921 Intent:</strong> Declarative rule (e.g., <em>Hospital Latency ≤ 5ms</em>, weight 1.0).</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-white dark:bg-[#1E293B]/85 border border-slate-200 dark:border-slate-700 space-y-2.5 shadow-sm">
                  <div className="text-base font-bold text-amber-700 dark:text-amber-300">
                    3. Decision &amp; Trade-Off Concepts
                  </div>
                  <ul className="text-sm text-slate-700 dark:text-slate-200 space-y-2 leading-relaxed">
                    <li><strong className="text-slate-950 dark:text-white">rAppAgent &amp; ConfigAction:</strong> Proposed change (Sleep, Boost, Offload).</li>
                    <li><strong className="text-slate-950 dark:text-white">Utility Score ($/min):</strong> Energy Saved + Throughput Gain − SLA Risk.</li>
                  </ul>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white dark:bg-slate-900/85 border border-slate-200 dark:border-slate-700/80 shadow-sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Executive Decision Formula (Shared Business Currency = $/min)
                </div>
                <div className="font-mono text-sm sm:text-base text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-[#0B192C] p-3.5 rounded-lg border border-emerald-200 dark:border-slate-800">
                  Net_Utility(Action) = Energy_Savings($/min) + Throughput_Gain($/min) − SLA_Breach_Risk($/min)
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveStage('kg')}
                  className="px-4 py-2 rounded-lg bg-[#0082F0] hover:bg-sky-500 text-white text-sm font-semibold flex items-center gap-1.5"
                >
                  Next: Knowledge Graph <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 3: KNOWLEDGE GRAPH */}
          {activeStage === 'kg' && (
            <div className="space-y-5">
              <div className="p-4 sm:p-5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-500/50 text-[15px] leading-relaxed text-slate-800 dark:text-slate-100">
                <span className="font-bold text-amber-800 dark:text-amber-300">Business Explanation: </span>
                A <strong>Knowledge Graph</strong> links all those semantic concepts together into a live, connected map of reality. Instead of scanning disconnected tables, the SMO traverses 2 hops from any proposed action to instantly see every neighbor cell, enterprise customer, and SLA intent it will impact.
              </div>

              <div className="p-5 rounded-xl bg-white dark:bg-[#1E293B]/85 border border-slate-200 dark:border-slate-700 shadow-sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4">
                  Live 2-Hop Graph Traversal Example (Why Hospital ER Sleep Is Blocked)
                </div>

                <div className="flex flex-wrap items-center gap-2.5 text-sm font-mono">
                  <span className="px-3.5 py-2 rounded-lg bg-sky-50 dark:bg-sky-950 border border-sky-400 text-sky-900 dark:text-sky-200 font-semibold">
                    EnergySaver-rApp
                  </span>
                  <span className="text-slate-500 dark:text-slate-300 text-xs">—PROPOSES→</span>
                  <span className="px-3.5 py-2 rounded-lg bg-amber-50 dark:bg-amber-950 border border-amber-400 text-amber-900 dark:text-amber-200 font-semibold">
                    CELL_SLEEP (CELL-04)
                  </span>
                  <span className="text-slate-500 dark:text-slate-300 text-xs">—TARGETS→</span>
                  <span className="px-3.5 py-2 rounded-lg bg-blue-50 dark:bg-[#0B192C] border border-[#0082F0] text-[#0082F0] dark:text-sky-300 font-semibold">
                    CELL-04 (HOSPITAL-ER)
                  </span>
                  <span className="text-slate-500 dark:text-slate-300 text-xs">—SERVES→</span>
                  <span className="px-3.5 py-2 rounded-lg bg-teal-50 dark:bg-teal-950 border border-teal-400 text-teal-900 dark:text-teal-200 font-semibold">
                    SLICE-URLLC-HOSP
                  </span>
                  <span className="text-slate-500 dark:text-slate-300 text-xs">←APPLIES_TO—</span>
                  <span className="px-3.5 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950 border border-emerald-500 text-emerald-900 dark:text-emerald-200 font-bold">
                    TMF921 Intent ($1,200/min SLA)
                  </span>
                </div>

                <div className="mt-4 text-sm text-slate-700 dark:text-slate-200">
                  Graph Size Right Now:{' '}
                  <span className="font-mono text-slate-950 dark:text-white font-bold">
                    {telemetry?.knowledge_graph?.stats?.node_count ?? 0} nodes
                  </span>{' '}
                  and{' '}
                  <span className="font-mono text-slate-950 dark:text-white font-bold">
                    {telemetry?.knowledge_graph?.stats?.edge_count ?? 0} relationships
                  </span>{' '}
                  updated every 2 seconds in the Center Panel.
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveStage('ontology')}
                  className="px-4 py-2 rounded-lg bg-[#0082F0] hover:bg-sky-500 text-white text-sm font-semibold flex items-center gap-1.5"
                >
                  Next: Formal Ontology <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 4: FORMAL ONTOLOGY */}
          {activeStage === 'ontology' && (
            <div className="space-y-5">
              <div className="p-4 sm:p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-500/50 text-[15px] leading-relaxed text-slate-800 dark:text-slate-100">
                <span className="font-bold text-emerald-800 dark:text-emerald-300">Business Explanation: </span>
                An <strong>Ontology</strong> is the formal rulebook &amp; logic layer sitting on top of the Knowledge Graph (written in W3C OWL/Turtle <code className="text-emerald-800 dark:text-emerald-200 font-mono font-semibold">schema.ttl</code>). Unlike a static graph, an ontology contains <strong>deterministic inference rules</strong> that automatically deduce new <code className="text-red-700 dark:text-red-300 font-mono font-semibold">CONFLICTS_WITH</code> edges—giving the Coordinator Agent mathematical proof to reject harmful actions and approve safe ones.
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-white dark:bg-[#1E293B]/85 border border-red-300 dark:border-red-500/50 shadow-sm">
                  <div className="text-sm font-mono font-bold text-red-700 dark:text-red-400">
                    Rule R1: Sleep vs. Critical SLA
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 mt-2 leading-relaxed">
                    Blocks sleeping or reducing power on any cell serving a protected URLLC/VIP Intent or acting as an offload neighbor for a congested cell.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-white dark:bg-[#1E293B]/85 border border-red-300 dark:border-red-500/50 shadow-sm">
                  <div className="text-sm font-mono font-bold text-red-700 dark:text-red-400">
                    Rule R2: Adjacent Interference
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 mt-2 leading-relaxed">
                    Detects when adjacent sectors boost TX power simultaneously or spill RF interference into a neighboring Hospital URLLC cell.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-white dark:bg-[#1E293B]/85 border border-red-300 dark:border-red-500/50 shadow-sm">
                  <div className="text-sm font-mono font-bold text-red-700 dark:text-red-400">
                    Rule R3: Handover Ping-Pong
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 mt-2 leading-relaxed">
                    Catches LoadBalancer offloading traffic into a neighbor cell at the exact moment EnergySaver tries to put that neighbor to sleep.
                  </p>
                </div>
              </div>

              {/* Live Business Impact Summary */}
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900/85 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-2.5 text-sm text-emerald-700 dark:text-emerald-300 font-semibold">
                  <ShieldCheck className="w-5 h-5 shrink-0" />
                  <span>
                    Live Proof ({telemetry?.scenario?.name || 'Current Scenario'}):{' '}
                    <span className="font-mono text-slate-950 dark:text-white">
                      {conflicts.length} active conflicts inferred
                    </span>{' '}
                    •{' '}
                    <span className="font-mono text-emerald-700 dark:text-emerald-300">
                      {kpis.conflicts_prevented ?? 0} prevented
                    </span>{' '}
                    •{' '}
                    <span className="font-mono text-emerald-700 dark:text-emerald-300">
                      ${Number(kpis.sla_breaches_avoided_usd || 0).toFixed(2)} SLA avoided
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowTtl((v) => !v)}
                  className="px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 text-xs text-[#0082F0] dark:text-sky-300 font-semibold flex items-center gap-2"
                >
                  <FileCode2 className="w-4 h-4" />
                  {showTtl ? 'Hide schema.ttl' : 'Inspect W3C schema.ttl'}
                </button>
              </div>

              {showTtl && (
                <pre className="p-4 rounded-xl bg-slate-900 dark:bg-slate-950 border border-slate-800 text-xs font-mono text-sky-200 max-h-72 overflow-auto whitespace-pre-wrap leading-relaxed">
                  {ttlText || 'Loading ontology schema.ttl...'}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
