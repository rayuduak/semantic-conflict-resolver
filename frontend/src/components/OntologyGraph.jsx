import React, { useMemo, useState } from 'react'
import ReactFlow, { Background, Controls, Handle, Position, MarkerType } from 'reactflow'
import {
  GitFork,
  Cpu,
  Radio,
  ShieldAlert,
  Layers,
  Building2,
  MapPin,
  Sliders,
  Focus,
} from 'lucide-react'

const TYPE_META = {
  rAppAgent: {
    border: 'border-sky-400 dark:border-sky-400/70',
    bg: 'bg-sky-50 dark:bg-sky-950/90',
    tag: 'text-sky-700 dark:text-sky-300',
    icon: Cpu,
    tier: 0,
  },
  ConfigAction: {
    border: 'border-amber-400 dark:border-amber-400/70',
    bg: 'bg-white dark:bg-slate-800/95',
    tag: 'text-amber-700 dark:text-amber-300',
    icon: Sliders,
    tier: 1,
  },
  CellSite: {
    border: 'border-[#0082F0] dark:border-[#0082F0]/80',
    bg: 'bg-blue-50/70 dark:bg-[#0B192C]/95',
    tag: 'text-[#0082F0] dark:text-[#38BDF8]',
    icon: Radio,
    tier: 2,
  },
  NetworkSlice: {
    border: 'border-teal-400 dark:border-teal-400/70',
    bg: 'bg-teal-50 dark:bg-teal-950/85',
    tag: 'text-teal-700 dark:text-teal-300',
    icon: Layers,
    tier: 3,
  },
  GeoZone: {
    border: 'border-slate-300 dark:border-slate-500/70',
    bg: 'bg-slate-100 dark:bg-slate-900/90',
    tag: 'text-slate-600 dark:text-slate-300',
    icon: MapPin,
    tier: 3,
  },
  Intent: {
    border: 'border-emerald-500 dark:border-emerald-400/80',
    bg: 'bg-emerald-50 dark:bg-emerald-950/90',
    tag: 'text-emerald-700 dark:text-emerald-300',
    icon: ShieldAlert,
    tier: 4,
  },
  EnterpriseCustomer: {
    border: 'border-indigo-300 dark:border-indigo-400/60',
    bg: 'bg-indigo-50 dark:bg-indigo-950/85',
    tag: 'text-indigo-700 dark:text-indigo-300',
    icon: Building2,
    tier: 4,
  },
}

function SemanticNode({ data }) {
  const meta = TYPE_META[data.node_type] || TYPE_META.CellSite
  const Icon = meta.icon
  const decision = data.properties?.decision || data.properties?.status

  let borderClass = meta.border
  if (data.in_conflict) {
    borderClass = 'border-[#EF4444] ring-2 ring-[#EF4444]/40'
  } else if (data.node_type === 'ConfigAction' && decision === 'APPROVED') {
    borderClass = 'border-[#10B981]'
  }

  return (
    <div
      className={`px-2.5 py-1.5 rounded-lg border shadow-sm dark:shadow-md min-w-[138px] max-w-[175px] backdrop-blur-sm ${meta.bg} ${borderClass}`}
    >
      <Handle type="target" position={Position.Top} className="!w-2 !h-2 !bg-slate-400" />

      <div className="flex items-center justify-between gap-1 mb-0.5">
        <span className={`text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 ${meta.tag}`}>
          <Icon className="w-2.5 h-2.5" />
          {data.node_type}
        </span>
        {data.node_type === 'ConfigAction' && decision && (
          <span
            className={`text-[8px] font-bold px-1 py-0.2 rounded ${
              decision === 'APPROVED'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-300'
                : decision === 'REJECTED'
                ? 'bg-red-100 text-red-800 dark:bg-red-500/25 dark:text-red-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-500/25 dark:text-amber-300'
            }`}
          >
            {decision === 'EXECUTED_UNCOORDINATED' ? 'UNCOORD' : decision}
          </span>
        )}
      </div>

      <div
        className="text-[11px] font-semibold text-slate-900 dark:text-slate-100 leading-tight truncate"
        title={data.label}
      >
        {data.label}
      </div>

      {data.node_type === 'CellSite' && data.properties?.prb_load_pct !== undefined && (
        <div className="text-[9px] font-mono text-slate-600 dark:text-slate-300 mt-0.5">
          PRB {data.properties.prb_load_pct}% • {data.properties.sinr_db}dB
        </div>
      )}

      {data.node_type === 'ConfigAction' &&
        data.properties?.net_utility_usd_per_min !== undefined && (
          <div
            className={`text-[9px] font-mono mt-0.5 font-semibold ${
              data.properties.net_utility_usd_per_min >= 0
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-red-600 dark:text-red-300'
            }`}
          >
            Net {data.properties.net_utility_usd_per_min >= 0 ? '+' : ''}$
            {data.properties.net_utility_usd_per_min}/m
          </div>
        )}

      <Handle type="source" position={Position.Bottom} className="!w-2 !h-2 !bg-slate-400" />
    </div>
  )
}

const NODE_TYPES = { semantic: SemanticNode }

function computeLayeredNodes(rawNodes) {
  const buckets = { 0: [], 1: [], 2: [], 3: [], 4: [] }
  rawNodes.forEach((n) => {
    const tier = TYPE_META[n.node_type]?.tier ?? 2
    buckets[tier].push(n)
  })

  const rowY = { 0: 16, 1: 120, 2: 235, 3: 345, 4: 455 }
  const positioned = []

  Object.entries(buckets).forEach(([tierStr, list]) => {
    const tier = Number(tierStr)
    const count = list.length
    const spacingX = count <= 4 ? 195 : count <= 6 ? 172 : 155
    const totalWidth = Math.max(0, (count - 1) * spacingX)
    const startX = 420 - totalWidth / 2

    list.forEach((n, idx) => {
      positioned.push({
        id: n.id,
        type: 'semantic',
        position: { x: startX + idx * spacingX, y: rowY[tier] },
        data: n,
        draggable: true,
      })
    })
  })

  return positioned
}

export default function OntologyGraph({
  knowledgeGraph,
  focusedSubgraph,
  selectedCellId,
  focusMode,
  onToggleFocusMode,
  conflicts = [],
  isDark = false,
}) {
  const [selectedConflict, setSelectedConflict] = useState(null)

  const activeGraph = focusMode === 'cell' && focusedSubgraph ? focusedSubgraph : knowledgeGraph

  const rfNodes = useMemo(
    () => computeLayeredNodes(activeGraph?.nodes || []),
    [activeGraph?.nodes]
  )

  const rfEdges = useMemo(() => {
    return (activeGraph?.edges || []).map((e) => {
      if (e.is_conflict) {
        const shortRule = (e.rule_id || 'CONFLICT').split('_')[0]
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          type: 'default',
          animated: true,
          zIndex: 50,
          className: 'conflict-edge-path',
          label: `CONFLICTS_WITH (${shortRule})`,
          labelStyle: {
            fill: isDark ? '#FCA5A5' : '#991B1B',
            fontSize: 9.5,
            fontWeight: 700,
          },
          labelBgStyle: {
            fill: isDark ? '#450A0A' : '#FEE2E2',
            fillOpacity: 0.95,
            stroke: '#EF4444',
          },
          labelBgPadding: [5, 3],
          labelBgBorderRadius: 4,
          markerEnd: { type: MarkerType.ArrowClosed, color: '#EF4444' },
          style: { stroke: '#EF4444', strokeWidth: 3 },
          data: e,
        }
      }

      const isNeighbor = e.relation === 'HAS_NEIGHBOR'
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        type: 'smoothstep',
        animated: e.relation === 'PROPOSES_ACTION',
        zIndex: 5,
        label: isNeighbor ? undefined : e.relation,
        labelStyle: {
          fill: isDark ? '#94A3B8' : '#475569',
          fontSize: 8.5,
          fontWeight: 600,
        },
        labelBgStyle: {
          fill: isDark ? '#0F172A' : '#F8FAFC',
          fillOpacity: 0.9,
        },
        style: {
          stroke:
            e.relation === 'PROPOSES_ACTION'
              ? '#0284C7'
              : e.relation === 'APPLIES_TO_SLICE'
              ? '#059669'
              : isNeighbor
              ? isDark
                ? 'rgba(148,163,184,0.16)'
                : 'rgba(100,116,139,0.2)'
              : isDark
              ? 'rgba(148,163,184,0.38)'
              : 'rgba(100,116,139,0.45)',
          strokeWidth: isNeighbor ? 1 : 1.5,
          strokeDasharray: isNeighbor ? '3 3' : undefined,
        },
        markerEnd: isNeighbor
          ? undefined
          : {
              type: MarkerType.ArrowClosed,
              color: isDark ? '#64748B' : '#475569',
              width: 14,
              height: 14,
            },
      }
    })
  }, [activeGraph?.edges, isDark])

  const conflictCount = conflicts.length

  return (
    <section className="flex flex-col h-full bg-white dark:bg-[#1E293B]/80 border border-slate-200 dark:border-slate-700/70 rounded-xl overflow-hidden shadow-sm dark:shadow-lg">
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-700/70 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <GitFork className="w-4 h-4 text-[#0082F0] shrink-0" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-800 dark:text-slate-200 truncate">
            TMF921 Intent &amp; Topology Knowledge Graph
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedCellId && (
            <button
              type="button"
              onClick={onToggleFocusMode}
              className={`px-2 py-1 rounded text-[10px] font-semibold border flex items-center gap-1 transition-colors ${
                focusMode === 'cell'
                  ? 'bg-[#0082F0]/15 text-[#0082F0] dark:text-sky-200 border-[#0082F0]'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:border-slate-400'
              }`}
              title="Toggle between Active Conflict Subgraph and 2-hop neighborhood of selected cell"
            >
              <Focus className="w-3 h-3" />
              {focusMode === 'cell' ? `2-Hop: ${selectedCellId}` : `Focus ${selectedCellId}`}
            </button>
          )}
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
              conflictCount > 0
                ? 'bg-red-100 text-red-700 border-red-300 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/50 animate-pulse'
                : 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/40'
            }`}
          >
            {conflictCount} CONFLICTS_WITH
          </span>
        </div>
      </div>

      {/* React Flow Live Knowledge Graph */}
      <div className="flex-1 min-h-0 relative bg-slate-50 dark:bg-[#0B192C]/70">
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          nodeTypes={NODE_TYPES}
          fitView
          fitViewOptions={{ padding: 0.14 }}
          minZoom={0.35}
          maxZoom={1.6}
          onEdgeClick={(_, edge) => {
            if (edge.data?.is_conflict) {
              setSelectedConflict(edge.data)
            }
          }}
        >
          <Background color={isDark ? '#1E293B' : '#CBD5E1'} gap={20} size={1} />
          <Controls showInteractive={false} />
        </ReactFlow>

        {selectedConflict && (
          <div className="absolute top-3 left-3 right-3 bg-red-50 dark:bg-red-950/95 border border-red-400 dark:border-red-500/70 rounded-lg p-2.5 shadow-xl z-20 flex items-start justify-between gap-3">
            <div className="text-[11px]">
              <div className="font-bold text-red-700 dark:text-red-300 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                {selectedConflict.rule_id} ({selectedConflict.severity}) • $
                {selectedConflict.sla_risk_usd}/min SLA Risk
              </div>
              <p className="text-red-900 dark:text-red-100/90 mt-0.5">{selectedConflict.reason}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedConflict(null)}
              className="text-xs text-red-700 dark:text-red-300 hover:text-red-950 dark:hover:text-white px-1.5 py-0.5 rounded bg-red-200/70 dark:bg-red-900/60"
            >
              Close
            </button>
          </div>
        )}
      </div>

      {/* Active Inferred Conflict Rules Strip */}
      <div className="px-3 py-2 border-t border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-slate-900/80 max-h-[112px] overflow-y-auto">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1 flex items-center justify-between">
          <span>Inferred Semantic Conflicts (Click edge or rule to inspect)</span>
          <span className="font-mono text-slate-500">
            {activeGraph?.stats?.node_count ?? 0} nodes • {activeGraph?.stats?.edge_count ?? 0} edges
          </span>
        </div>

        {conflicts.length === 0 ? (
          <div className="text-[11px] text-emerald-700 dark:text-emerald-400/90 py-1">
            No semantic conflicts detected — all proposed rApp actions satisfy TMF921 Intents.
          </div>
        ) : (
          <div className="space-y-1">
            {conflicts.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-2 text-[11px] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 rounded px-2 py-1"
              >
                <div className="truncate text-red-900 dark:text-red-200">
                  <span className="font-mono font-bold text-red-700 dark:text-red-400 mr-1.5">
                    [{c.rule_id}]
                  </span>
                  <span>
                    {c.source_label} <span className="text-red-600 dark:text-red-400 font-bold">⚡</span>{' '}
                    {c.target_label}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-red-700 dark:text-red-300 shrink-0 font-semibold">
                  ${c.sla_risk_usd}/m risk
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
