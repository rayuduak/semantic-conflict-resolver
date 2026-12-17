import React, { useState } from 'react'
import {
  X,
  Briefcase,
  AlertOctagon,
  TrendingUp,
  Cpu,
  ShieldCheck,
  Zap,
  DollarSign,
  CheckCircle2,
  GitMerge,
} from 'lucide-react'

const TABS = [
  { id: 'all', label: 'Full Executive Pitch (3 Pillars)' },
  { id: 'problem', label: '1. Problem Statement' },
  { id: 'business', label: '2. Business Solution' },
  { id: 'technical', label: '3. Technical Solution' },
]

export default function BusinessPitchModal({ open, onClose, telemetry }) {
  const [activeTab, setActiveTab] = useState('all')

  if (!open) return null

  const kpis = telemetry?.kpis || {}
  const conflicts = telemetry?.conflicts || []

  const showProblem = activeTab === 'all' || activeTab === 'problem'
  const showBusiness = activeTab === 'all' || activeTab === 'business'
  const showTechnical = activeTab === 'all' || activeTab === 'technical'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-[95vw] max-w-[1360px] h-[90vh] flex flex-col bg-white dark:bg-[#0F223D] border border-slate-300 dark:border-slate-600/80 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-[#0B192C] border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#0082F0]/15 dark:bg-[#0082F0]/20 border border-[#0082F0]/50 flex items-center justify-center shrink-0">
              <Briefcase className="w-6 h-6 text-[#0082F0]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                Business Pitch: Autonomous RAN Semantic Conflict Resolver (rApp-SCR)
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                Executive Narrative — Problem Statement, Functional Business Solution &amp; Technical Architecture
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-200/70 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white border border-slate-300 dark:border-slate-700"
            title="Close Business Pitch"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Filter Tabs */}
        <div className="px-6 py-3 bg-slate-100/80 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {TABS.map((tab) => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all border ${
                    active
                      ? 'bg-[#0082F0] text-white border-[#0082F0] shadow-sm'
                      : 'bg-white dark:bg-[#0B192C] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* Live Demo Proof Strip */}
          <div className="flex items-center gap-3 text-xs font-mono bg-white dark:bg-[#0B192C] px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700">
            <span className="text-slate-500 dark:text-slate-400">Live Proof:</span>
            <span className="text-emerald-700 dark:text-emerald-300 font-bold">
              {kpis.conflicts_prevented ?? 0} Conflicts Prevented
            </span>
            <span className="text-slate-300 dark:text-slate-600">|</span>
            <span className="text-[#0082F0] dark:text-sky-300 font-bold">
              {Number(kpis.energy_saved_pct || 0).toFixed(1)}% Energy Saved
            </span>
            <span className="text-slate-300 dark:text-slate-600">|</span>
            <span className="text-emerald-700 dark:text-emerald-400 font-bold">
              ${Number(kpis.sla_breaches_avoided_usd || 0).toFixed(2)} SLA Avoided
            </span>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50 dark:bg-[#0B192C]/75">
          {/* 1. PROBLEM STATEMENT (DETAILED) */}
          {showProblem && (
            <section className="rounded-2xl bg-white dark:bg-[#1E293B]/80 border border-red-300 dark:border-red-500/45 p-5 sm:p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-700/70 pb-3">
                <div className="p-2 rounded-lg bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400">
                  <AlertOctagon className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-red-600 dark:text-red-400 font-bold">
                    Pillar 01 — Detailed Problem Statement
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    The Multi-rApp &ldquo;Ping-Pong&rdquo; &amp; Siloed Automation Crisis in Open RAN
                  </h3>
                </div>
              </div>

              <p className="text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
                In modern 5G and Open RAN (Ericsson EIAP / SMO) deployments, telecom operators run multiple autonomous optimization applications (<strong>rApps</strong>) simultaneously over the same physical cell footprint. Each rApp is built—often by different teams or third-party vendors—to maximize a single local objective using disconnected telemetry tables:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B192C]/85 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <div className="text-sm font-bold text-amber-700 dark:text-amber-300">
                    1. Parameter &ldquo;Ping-Pong&rdquo; Loops
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    <strong>EnergySaver-rApp</strong> puts low-PRB cells to sleep while <strong>LoadBalancer-rApp</strong> simultaneously offloads Stadium surge traffic into those exact neighbor cells—causing handover failures, radio link drops, and oscillating config overwrites every cycle.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B192C]/85 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <div className="text-sm font-bold text-red-700 dark:text-red-300">
                    2. Blindness to Enterprise SLAs
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    A Hospital ER cell running at 31% PRB looks &ldquo;idle&rdquo; in raw radio tables. Sleeping it or blasting co-channel TX power from an adjacent Stadium sector degrades SINR and breaches <strong>$1,200/min URLLC healthcare contracts</strong>.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B192C]/85 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <div className="text-sm font-bold text-[#0082F0] dark:text-sky-300">
                    3. Loss of Trust in Autonomy
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    Because hardcoded rule scripts cannot keep up with dynamic RF topology + slice contracts, NOC teams turn off closed-loop automation—leaving up to <strong>30–40% green energy savings</strong> and automated congestion relief on the table.
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* 2. FUNCTIONAL SOLUTION FOR BUSINESS */}
          {showBusiness && (
            <section className="rounded-2xl bg-white dark:bg-[#1E293B]/80 border border-emerald-300 dark:border-[#10B981]/50 p-5 sm:p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-700/70 pb-3">
                <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-bold">
                    Pillar 02 — Functional Solution for Business
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Intent-Driven SMO Guardrails &amp; Commercial Value Arbitration
                  </h3>
                </div>
              </div>

              <p className="text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
                Instead of forcing rApp vendors to coordinate with each other, we introduce a <strong>Semantic Coordinator Plane</strong> inside the SMO that intercepts every proposed rApp change before network execution, evaluates business impact in real dollars per minute (<strong>$/min</strong>), and approves only conflict-free, SLA-safe actions.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B192C]/85 border border-emerald-200 dark:border-emerald-500/35 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                    <ShieldCheck className="w-4 h-4" /> Zero-Breach SLA Protection
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    Every B2B slice contract (Metro Hospital URLLC, Apex Stadium VIP, FinCore Downtown) is modeled as a formal <strong>TM Forum TMF921 Intent</strong>. Any action threatening a critical SLA is automatically blocked before reaching the RAN.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B192C]/85 border border-sky-200 dark:border-sky-500/35 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0082F0] dark:text-sky-300">
                    <Zap className="w-4 h-4" /> Safe, Provable Green Savings
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    Sustainability and network quality stop competing: the Coordinator blocks unsafe Hospital sleep while <strong>approving safe energy sleep</strong> on low-risk Residential sectors (e.g., <code className="text-[#0082F0] dark:text-sky-200 font-semibold">CELL-10</code>), locking in verifiable kWh reductions.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B192C]/85 border border-amber-200 dark:border-amber-500/35 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-amber-700 dark:text-amber-300">
                    <DollarSign className="w-4 h-4" /> Transparent Executive Auditability
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    Every decision outputs a human-readable reasoning trace and exact trade-off math (e.g., <em>+$0.45/min energy vs. -$1,200/min SLA risk</em>), giving engineering, finance, and enterprise SLA teams full confidence.
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* 3. TECHNICAL SOLUTION (CLEAR ARTICULATION) */}
          {showTechnical && (
            <section className="rounded-2xl bg-white dark:bg-[#1E293B]/80 border border-sky-300 dark:border-[#0082F0]/60 p-5 sm:p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-700/70 pb-3">
                <div className="p-2 rounded-lg bg-sky-100 dark:bg-[#0082F0]/20 text-[#0082F0] dark:text-[#38BDF8]">
                  <Cpu className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#0082F0] dark:text-[#38BDF8] font-bold">
                    Pillar 03 — Technical Solution &amp; What We Are Solving
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Deterministic Knowledge Graph Reasoning + Combinatorial Utility Optimization (&lt; 150 ms)
                  </h3>
                </div>
              </div>

              <p className="text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
                <strong>What we are solving technically:</strong> Real-time multi-agent semantic &amp; topological conflict resolution over coupled RF parameters, without heavy external database latency or brittle black-box AI guesses. We solve this in four deterministic steps every 2-second telemetry cycle:
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B192C]/90 border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <div className="text-sm font-bold text-[#0082F0] dark:text-sky-300 flex items-center gap-2">
                    <GitMerge className="w-4 h-4" /> Step A &amp; B: Formal Ontology + Live 2-Hop Graph
                  </div>
                  <ul className="text-sm text-slate-700 dark:text-slate-300 space-y-2 leading-relaxed">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>
                        <strong>W3C OWL/Turtle Schema (<code className="text-[#0082F0] dark:text-sky-200">schema.ttl</code>):</strong> Standardizes <code className="font-semibold">CellSite</code>, <code className="font-semibold">GeoZone</code>, <code className="font-semibold">NetworkSlice</code>, <code className="font-semibold">EnterpriseCustomer</code>, <code className="font-semibold">tmf921:Intent</code>, <code className="font-semibold">rAppAgent</code>, and <code className="font-semibold">ConfigAction</code>.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>
                        <strong>In-Memory NetworkX MultiDiGraph:</strong> Fuses Xn neighbor adjacency (<code className="font-semibold">HAS_NEIGHBOR</code>), slice bindings (<code className="font-semibold">SERVES_SLICE</code>), and live telemetry into 2-hop subgraphs in sub-millisecond memory lookups.
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B192C]/90 border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <div className="text-sm font-bold text-amber-700 dark:text-amber-300 flex items-center gap-2">
                    <Cpu className="w-4 h-4" /> Step C &amp; D: 3 Conflict Rules + Exact Utility Solver
                  </div>
                  <ul className="text-sm text-slate-700 dark:text-slate-300 space-y-2 leading-relaxed">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        <strong>3 Deterministic Inference Rules:</strong> Dynamically assert pulsing <code className="text-red-600 dark:text-red-300 font-semibold">CONFLICTS_WITH</code> edges for <strong>R1</strong> (Sleep vs. Critical SLA / Same-Cell / Neighbor Offload), <strong>R2</strong> (Adjacent Power Boost / URLLC SINR Bleed), and <strong>R3</strong> (Handover Offload Ping-Pong).
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>
                        <strong>Exact Conflict-Free Subset Optimization:</strong> Searches feasible conflict-free action sets maximizing <code className="text-emerald-700 dark:text-emerald-300 font-semibold">ΔEnergy($) + ΔThroughput($) − SLA_Risk($)</code>, then streams decisions via FastAPI <code className="text-[#0082F0] dark:text-sky-200">/ws/telemetry</code> to React Flow.
                      </span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B192C]/90 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="text-sm font-bold text-[#0082F0] dark:text-sky-300 flex items-center gap-2">
                  <Zap className="w-4 h-4" /> The Autonomous Agents (3 Competing rApps + 1 Coordinator)
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  Each rApp pursues its own local RAN objective <strong>without global semantic visibility</strong> into competing agents or TMF921 enterprise intents — this is precisely what manufactures the conflicts the Coordinator must then arbitrate.
                </p>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="text-left border-b border-slate-300 dark:border-slate-700">
                        <th className="py-2 pr-3 font-semibold text-slate-900 dark:text-white">Agent ID</th>
                        <th className="py-2 pr-3 font-semibold text-slate-900 dark:text-white">Agent Name</th>
                        <th className="py-2 pr-3 font-semibold text-slate-900 dark:text-white">Local Objective</th>
                        <th className="py-2 font-semibold text-slate-900 dark:text-white">Vendor</th>
                      </tr>
                    </thead>
                    <tbody className="text-slate-700 dark:text-slate-300">
                      <tr className="border-b border-slate-200 dark:border-slate-800">
                        <td className="py-2 pr-3 font-mono text-[#0082F0] dark:text-sky-200 whitespace-nowrap">RAPP-ENERGY</td>
                        <td className="py-2 pr-3 font-semibold whitespace-nowrap">EnergySaver-rApp</td>
                        <td className="py-2 pr-3">Minimize cluster power draw via carrier sleep &amp; TX reduction</td>
                        <td className="py-2 whitespace-nowrap">Ericsson rApp Studio</td>
                      </tr>
                      <tr className="border-b border-slate-200 dark:border-slate-800">
                        <td className="py-2 pr-3 font-mono text-[#0082F0] dark:text-sky-200 whitespace-nowrap">RAPP-COVERAGE</td>
                        <td className="py-2 pr-3 font-semibold whitespace-nowrap">CoverageOptimizer-rApp</td>
                        <td className="py-2 pr-3">Eliminate congestion &amp; cell-edge SINR holes via TX power boost</td>
                        <td className="py-2 whitespace-nowrap">Ericsson rApp Studio</td>
                      </tr>
                      <tr className="border-b border-slate-200 dark:border-slate-800">
                        <td className="py-2 pr-3 font-mono text-[#0082F0] dark:text-sky-200 whitespace-nowrap">RAPP-LOADBAL</td>
                        <td className="py-2 pr-3 font-semibold whitespace-nowrap">LoadBalancer-rApp</td>
                        <td className="py-2 pr-3">Rebalance PRB utilization across Xn neighbors via CIO offload</td>
                        <td className="py-2 whitespace-nowrap">3rd-Party O-RAN rApp</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-3 font-mono text-emerald-700 dark:text-emerald-300 whitespace-nowrap">COORDINATOR</td>
                        <td className="py-2 pr-3 font-semibold whitespace-nowrap">CoordinatorAgent</td>
                        <td className="py-2 pr-3">
                          Global arbiter — detects <code className="text-red-600 dark:text-red-300 font-semibold">CONFLICTS_WITH</code> edges, then approves or rejects proposed actions to maximize net utility
                        </td>
                        <td className="py-2 whitespace-nowrap">Semantic Resolver Core</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-700 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="text-slate-950 dark:text-white">Production Path (EIAP Ready):</strong> Swap in-memory NetworkX → Neo4j / RDF GraphDB; swap simulated telemetry → O-RAN R1 / VES Kafka stream.
                </span>
                <span className="font-mono text-emerald-700 dark:text-emerald-300 font-semibold">
                  Active Conflicts Detected Now: {conflicts.length}
                </span>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
