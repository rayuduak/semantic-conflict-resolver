import React, { useState } from 'react'
import {
  X,
  Network,
  Database,
  GitMerge,
  Lightbulb,
  Layers,
  EyeOff,
  Scale,
  CheckCircle2,
  AlertTriangle,
  Code2,
} from 'lucide-react'

const TABS = [
  { id: 'all', label: 'Full Rationale' },
  { id: 'core', label: '1. The Core Distinction' },
  { id: 'advantages', label: '2. The Five Advantages' },
  { id: 'walkthrough', label: '3. Worked Example' },
  { id: 'tradeoffs', label: '4. Honest Trade-offs' },
]

const ADVANTAGES = [
  {
    icon: GitMerge,
    tone: 'sky',
    title: 'A. Multi-Hop Reasoning Without Combinatorial JOINs',
    code: '_get_cell_slices() · _get_slice_intents() · _get_neighbors()',
    body: 'Every conflict rule must walk a chain: ConfigAction → CellSite → NetworkSlice → TMF921 Intent, plus a sideways branch across HAS_NEIGHBOR into the adjacent cell\'s slices and intents.',
    points: [
      'In the graph this is composable pointer-chasing — each helper is an adjacency lookup over edges already materialized in memory at load time.',
      'Relationally, the same question is a 4–5 table JOIN, and the neighbor branch makes it self-referential (cell → neighbor → cell → slice → intent). Query planners degrade badly on recursive self-joins.',
      'The decisive difference: in SQL, hop count is hardcoded into the query text — a third hop means rewriting every query. In the graph, depth is a runtime parameter.',
    ],
  },
  {
    icon: Lightbulb,
    tone: 'amber',
    title: 'B. Inferred Edges — Facts Nobody Ever Wrote Down',
    code: 'run_conflict_inference() → asserts CONFLICTS_WITH',
    body: 'This is the advantage a relational table genuinely cannot replicate. The inference pass writes brand-new edges into the graph: CONFLICTS_WITH, between two competing ConfigActions. No one inserted them.',
    points: [
      'They are derived from topology by rule evaluation, asserted into the graph, then cleared and recomputed on every 2-second telemetry cycle.',
      'A relational schema records what IS. An ontology lets you assert what FOLLOWS. Conflicts here are not stored data — they are conclusions.',
      'Once asserted, a conclusion becomes ordinary graph structure: the UI renders it, and the optimizer treats conflict-freeness as a traversable graph property rather than an opaque boolean.',
      'A table-based design computes conflicts into application variables, where they are invisible to any further querying.',
    ],
  },
  {
    icon: EyeOff,
    tone: 'violet',
    title: 'C. Bounded Visibility Becomes Structural, Not Procedural',
    code: 'export_2hop_subgraph(depth)',
    body: 'The rApps are specified to act "without global semantic visibility into competing agents or TMF921 enterprise intents." The graph makes that enforceable by construction rather than by discipline.',
    points: [
      'An agent reasons over the subgraph reachable from its own actions — scope is defined by traversal distance, a property of the data itself.',
      'With tables, every agent holds the same SELECT access to every row. Partial visibility degenerates into a filtering convention that any query can forget to apply.',
      'This matters for the demonstration: the conflicts are supposed to occur. Local-only reasoning must be the natural default, with the Coordinator\'s global view as the explicit exception.',
    ],
  },
  {
    icon: Layers,
    tone: 'emerald',
    title: 'D. Heterogeneous Entities Traversed in One Pass',
    code: 'node_type · uniform node model',
    body: 'Seven entity classes — CellSite, GeoZone, NetworkSlice, EnterpriseCustomer, Intent, rAppAgent, ConfigAction — participate in a single traversal.',
    points: [
      'Relationally that is seven tables with seven incompatible shapes. A rule spanning them needs a UNION of mismatched column sets, or an EAV table that discards typing altogether.',
      'In the graph, node_type is simply an attribute. Nodes stay structurally uniform while the ontology supplies the semantics.',
      'Consequence: a new entity class is added without a schema migration and without touching existing rules.',
    ],
  },
  {
    icon: Code2,
    tone: 'sky',
    title: 'E. The Schema Travels With the Data',
    code: 'schema.ttl — W3C OWL / Turtle',
    body: 'The ontology is machine-readable and portable, expressed in an open standard rather than locked inside a vendor DDL dialect.',
    points: [
      'DDL expresses cardinality and foreign keys, but cannot state that CONFLICTS_WITH is symmetric, or that Sleep and PowerBoost are semantically opposed actions.',
      'In a relational design that knowledge lives in Python — undocumented, unexportable, and invisible to any other system.',
      'This is what makes the production path credible: swapping in-memory NetworkX for Neo4j or an RDF GraphDB preserves the semantics, because they live in the ontology rather than the engine.',
    ],
  },
]

const TONES = {
  sky: {
    text: 'text-[#0082F0] dark:text-sky-300',
    chip: 'bg-sky-100 dark:bg-[#0082F0]/20 border-[#0082F0]/50',
    icon: 'text-[#0082F0]',
    bullet: 'text-[#0082F0] dark:text-sky-400',
  },
  amber: {
    text: 'text-amber-700 dark:text-amber-300',
    chip: 'bg-amber-100 dark:bg-amber-500/15 border-amber-500/50',
    icon: 'text-amber-600 dark:text-amber-400',
    bullet: 'text-amber-600 dark:text-amber-400',
  },
  emerald: {
    text: 'text-emerald-700 dark:text-emerald-300',
    chip: 'bg-emerald-100 dark:bg-emerald-500/15 border-emerald-500/50',
    icon: 'text-emerald-600 dark:text-emerald-400',
    bullet: 'text-emerald-600 dark:text-emerald-400',
  },
  violet: {
    text: 'text-violet-700 dark:text-violet-300',
    chip: 'bg-violet-100 dark:bg-violet-500/15 border-violet-500/50',
    icon: 'text-violet-600 dark:text-violet-400',
    bullet: 'text-violet-600 dark:text-violet-400',
  },
}

export default function WhyOntologyModal({ open, onClose, telemetry }) {
  const [activeTab, setActiveTab] = useState('all')

  if (!open) return null

  const conflicts = telemetry?.conflicts || []

  const showCore = activeTab === 'all' || activeTab === 'core'
  const showAdvantages = activeTab === 'all' || activeTab === 'advantages'
  const showWalkthrough = activeTab === 'all' || activeTab === 'walkthrough'
  const showTradeoffs = activeTab === 'all' || activeTab === 'tradeoffs'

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
              <Network className="w-6 h-6 text-[#0082F0]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                Why Ontology? Knowledge Graph vs. Relational Tables
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                Why the agents reason over an OWL-typed graph instead of a database schema &mdash; and where that choice stops paying
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-200/70 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white border border-slate-300 dark:border-slate-700"
            title="Close Why Ontology"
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
                      ? 'bg-[#0082F0] text-white border-[#0082F0] shadow'
                      : 'bg-white dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Inferred conflicts live right now:{' '}
            <span className="text-emerald-700 dark:text-emerald-300 font-bold">{conflicts.length}</span>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 bg-slate-100/60 dark:bg-[#0B192C]/50">
          {/* ---------------- 1. CORE DISTINCTION ---------------- */}
          {showCore && (
            <section className="rounded-2xl bg-white dark:bg-[#1E293B]/80 border border-sky-300 dark:border-[#0082F0]/60 p-5 sm:p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-700/70 pb-3">
                <div className="p-2 rounded-lg bg-sky-100 dark:bg-[#0082F0]/20 text-[#0082F0] dark:text-[#38BDF8]">
                  <Network className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#0082F0] dark:text-[#38BDF8] font-bold">
                    Section 01 &mdash; The Core Distinction
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Relationships as First-Class Objects, Not Query-Time Reconstructions
                  </h3>
                </div>
              </div>

              <p className="text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
                The advantage is not storage &mdash; a graph and a table can hold identical facts. The advantage is that{' '}
                <strong>relationships are traversable objects rather than something rebuilt on every query</strong>. Our agents never
                ask <em>&ldquo;which rows match?&rdquo;</em> They ask <em>&ldquo;what is reachable from here, and what does that
                reachability mean?&rdquo;</em>
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B192C]/90 border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <div className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <Database className="w-4 h-4" /> Relational Table + Semantic Model
                  </div>
                  <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-2 leading-relaxed">
                    <li>&bull; Records <strong>what is</strong> &mdash; rows of asserted fact.</li>
                    <li>&bull; Relationships are foreign keys, resolved by the planner at query time.</li>
                    <li>&bull; Hop depth is <strong>baked into the SQL text</strong>.</li>
                    <li>&bull; Derived knowledge lives in application memory, invisible to further queries.</li>
                    <li>&bull; A &ldquo;semantic layer&rdquo; (dbt, BI metrics) renames and aggregates columns &mdash; it does not <em>infer</em>.</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-sky-50 dark:bg-[#0B192C]/90 border border-sky-300 dark:border-[#0082F0]/50 space-y-2.5">
                  <div className="text-sm font-bold text-[#0082F0] dark:text-sky-300 flex items-center gap-2">
                    <Network className="w-4 h-4" /> Ontology + Knowledge Graph
                  </div>
                  <ul className="text-sm text-slate-700 dark:text-slate-300 space-y-2 leading-relaxed">
                    <li>&bull; Expresses <strong>what follows</strong> &mdash; conclusions derived from structure.</li>
                    <li>&bull; Relationships are edges: typed, directional, independently attributed.</li>
                    <li>&bull; Hop depth is a <strong>runtime parameter</strong>.</li>
                    <li>&bull; Derived knowledge is written back as edges, then traversed like any other fact.</li>
                    <li>&bull; The ontology carries meaning the data model itself can enforce and export.</li>
                  </ul>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#0082F0]/10 dark:bg-[#0082F0]/15 border border-[#0082F0]/40 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                <strong className="text-slate-950 dark:text-white">The one-line version:</strong> A relational database answers{' '}
                <em>what is</em>. An ontology-backed knowledge graph answers <em>what follows</em> &mdash; and in conflict
                resolution the conflicts are never stored, they are inferred from topology at 2-second cadence.
              </div>
            </section>
          )}

          {/* ---------------- 2. FIVE ADVANTAGES ---------------- */}
          {showAdvantages && (
            <section className="rounded-2xl bg-white dark:bg-[#1E293B]/80 border border-sky-300 dark:border-[#0082F0]/60 p-5 sm:p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-700/70 pb-3">
                <div className="p-2 rounded-lg bg-sky-100 dark:bg-[#0082F0]/20 text-[#0082F0] dark:text-[#38BDF8]">
                  <GitMerge className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#0082F0] dark:text-[#38BDF8] font-bold">
                    Section 02 &mdash; The Five Advantages
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    What the Agents Gain, Grounded in the Running Code
                  </h3>
                </div>
              </div>

              <div className="space-y-4">
                {ADVANTAGES.map((adv) => {
                  const tone = TONES[adv.tone]
                  const Icon = adv.icon
                  return (
                    <div
                      key={adv.title}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B192C]/90 border border-slate-200 dark:border-slate-700 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className={`text-sm font-bold flex items-center gap-2 ${tone.text}`}>
                          <Icon className="w-4 h-4" /> {adv.title}
                        </div>
                        <code className={`text-[11px] font-mono px-2 py-1 rounded-md border ${tone.chip} ${tone.text}`}>
                          {adv.code}
                        </code>
                      </div>

                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{adv.body}</p>

                      <ul className="space-y-2">
                        {adv.points.map((pt, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                            <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${tone.bullet}`} />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* ---------------- 3. WORKED EXAMPLE ---------------- */}
          {showWalkthrough && (
            <section className="rounded-2xl bg-white dark:bg-[#1E293B]/80 border border-amber-300 dark:border-amber-500/50 p-5 sm:p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-700/70 pb-3">
                <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  <Lightbulb className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-amber-700 dark:text-amber-300 font-bold">
                    Section 03 &mdash; Worked Example
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    One Conflict, Traced Both Ways
                  </h3>
                </div>
              </div>

              <p className="text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
                <strong>The scenario:</strong> EnergySaver-rApp proposes sleeping a carrier on <code className="font-semibold">CELL-042</code>.
                Independently, LoadBalancer-rApp proposes offloading traffic <em>onto</em> that same cell from an Xn neighbor. Neither
                agent can see the other. A URLLC slice bound to <code className="font-semibold">CELL-042</code> carries an enterprise
                SLA intent. Is this a conflict?
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B192C]/90 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <Database className="w-4 h-4" /> The Relational Path
                  </div>
                  <ol className="text-sm text-slate-600 dark:text-slate-400 space-y-2 leading-relaxed list-decimal list-inside">
                    <li>JOIN <code>actions</code> → <code>cells</code> to find co-targeted cells.</li>
                    <li>Self-JOIN <code>cells</code> → <code>neighbors</code> → <code>cells</code> for the Xn branch.</li>
                    <li>JOIN onward to <code>cell_slices</code> → <code>slices</code> → <code>slice_intents</code> → <code>intents</code>.</li>
                    <li>Filter for critical SLA tiers across the union of both paths.</li>
                    <li>Pull the result into Python, compare pairs, hold the verdict in a variable.</li>
                  </ol>
                  <div className="text-xs text-red-700 dark:text-red-300 leading-relaxed border-t border-slate-200 dark:border-slate-700 pt-2.5">
                    <strong>Cost:</strong> a 5-way JOIN with a recursive self-join, re-executed every 2 seconds. The verdict exists
                    only in application memory &mdash; the optimizer cannot query it, and the UI cannot render it without a separate
                    hand-built payload. A fourth hop means rewriting the SQL.
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-[#0B192C]/90 border border-emerald-300 dark:border-emerald-500/40 space-y-3">
                  <div className="text-sm font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                    <Network className="w-4 h-4" /> The Knowledge Graph Path
                  </div>
                  <ol className="text-sm text-slate-700 dark:text-slate-300 space-y-2 leading-relaxed list-decimal list-inside">
                    <li>From the ConfigAction node, hop to its target CellSite.</li>
                    <li>Follow <code className="font-semibold">SERVES_SLICE</code>, then <code className="font-semibold">APPLIES_TO_SLICE</code> to reach the intent.</li>
                    <li>Follow <code className="font-semibold">HAS_NEIGHBOR</code> and repeat &mdash; same helpers, one hop further.</li>
                    <li>Rule R1 fires and <strong>asserts a new edge</strong>: <code className="text-red-600 dark:text-red-300 font-semibold">CONFLICTS_WITH</code>.</li>
                  </ol>
                  <div className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed border-t border-emerald-200 dark:border-emerald-800/60 pt-2.5">
                    <strong>Result:</strong> the conflict is now part of the graph. The solver treats conflict-freeness as a
                    structural property while searching feasible action subsets; React Flow renders the same edge as a pulsing red
                    line; the audit trail is the edge itself. Nothing was hand-marshalled.
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                <strong className="text-slate-950 dark:text-white">The point of the comparison:</strong> both approaches can reach
                the same verdict. Only one leaves that verdict in a form the next stage &mdash; optimizer, renderer, auditor &mdash;
                can consume without translation.
              </div>
            </section>
          )}

          {/* ---------------- 4. TRADE-OFFS ---------------- */}
          {showTradeoffs && (
            <section className="rounded-2xl bg-white dark:bg-[#1E293B]/80 border border-slate-300 dark:border-slate-600/70 p-5 sm:p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-700/70 pb-3">
                <div className="p-2 rounded-lg bg-slate-200 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300">
                  <Scale className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400 font-bold">
                    Section 04 &mdash; Honest Trade-offs
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Where a Relational Database Still Wins
                  </h3>
                </div>
              </div>

              <p className="text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
                The defensible claim is <strong>not</strong> &ldquo;graphs beat tables.&rdquo; It is that relationship-dense,
                multi-hop, inference-driven workloads are where graphs win &mdash; and real-time semantic conflict resolution is
                squarely one of those. A billing system should stay relational.
              </p>

              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B192C]/90 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" /> Set-Wide Aggregation
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    &ldquo;Average PRB utilization by region over 30 days&rdquo; &mdash; SQL wins decisively. Columnar storage and
                    mature query planners are built for exactly this. Graphs are comparatively poor at aggregates spanning the whole
                    node set.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B192C]/90 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" /> Transactional Guarantees &amp; Tooling
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Mature relational ecosystems lead on ACID semantics, backup and restore, access control, and operational
                    tooling. Graph stores have closed much of this gap, but have not erased it.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B192C]/90 border border-amber-300 dark:border-amber-600/50 space-y-2">
                  <div className="text-sm font-bold text-amber-700 dark:text-amber-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" /> This Implementation Specifically
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    The current engine is <strong>in-memory and single-process</strong> &mdash; no durability, no concurrent writers,
                    with access serialized behind a single state lock. That is the correct scope for a proof of concept, and it is
                    precisely what the production swap addresses.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/60 text-sm text-slate-700 dark:text-slate-200 leading-relaxed flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="text-slate-950 dark:text-white">Production Path:</strong> in-memory NetworkX &rarr; Neo4j /
                  RDF GraphDB; simulated telemetry &rarr; O-RAN R1 / VES Kafka stream. The ontology is unchanged by either swap.
                </span>
                <span className="font-mono text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                  schema.ttl is the contract
                </span>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
