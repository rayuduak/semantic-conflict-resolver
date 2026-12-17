import React, { useMemo } from 'react'
import { Radio, ShieldCheck, Moon, AlertTriangle, Activity, Zap } from 'lucide-react'

const STATUS_STYLES = {
  conflict: {
    fillDark: 'rgba(239, 68, 68, 0.22)',
    fillLight: 'rgba(239, 68, 68, 0.14)',
    stroke: '#EF4444',
    badgeBg: 'bg-red-100 text-red-700 border-red-300 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/40',
    label: 'Conflict',
  },
  congested: {
    fillDark: 'rgba(245, 158, 11, 0.20)',
    fillLight: 'rgba(245, 158, 11, 0.16)',
    stroke: '#F59E0B',
    badgeBg: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40',
    label: 'Congested',
  },
  protected: {
    fillDark: 'rgba(0, 130, 240, 0.22)',
    fillLight: 'rgba(0, 130, 240, 0.14)',
    stroke: '#0082F0',
    badgeBg: 'bg-sky-100 text-sky-800 border-sky-300 dark:bg-[#0082F0]/20 dark:text-sky-300 dark:border-[#0082F0]/40',
    label: 'URLLC Protected',
  },
  sleeping: {
    fillDark: 'rgba(30, 41, 59, 0.8)',
    fillLight: 'rgba(226, 232, 240, 0.85)',
    stroke: '#64748B',
    badgeBg: 'bg-slate-200 text-slate-700 border-slate-300 dark:bg-slate-700/60 dark:text-slate-300 dark:border-slate-600',
    label: 'Eco Sleep',
  },
  nominal: {
    fillDark: 'rgba(16, 185, 129, 0.16)',
    fillLight: 'rgba(16, 185, 129, 0.14)',
    stroke: '#10B981',
    badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40',
    label: 'Nominal',
  },
}

const ZONE_BOXES = [
  { name: 'STADIUM ZONE', x: 18, y: 36, w: 175, h: 170, color: '#D97706' },
  { name: 'HOSPITAL URLLC', x: 198, y: 78, w: 112, h: 185, color: '#0082F0' },
  { name: 'DOWNTOWN FINCORE', x: 315, y: 36, w: 168, h: 185, color: '#0284C7' },
  { name: 'RESIDENTIAL', x: 105, y: 272, w: 300, h: 108, color: '#059669' },
]

function hexPoints(cx, cy, r) {
  const pts = []
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30)
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`)
  }
  return pts.join(' ')
}

export default function NetworkHexMap({
  cells = [],
  proposedActions = [],
  conflicts = [],
  selectedCellId,
  onSelectCell,
  isDark = false,
}) {
  const cellById = useMemo(() => {
    const map = {}
    cells.forEach((c) => {
      map[c.id] = c
    })
    return map
  }, [cells])

  const conflictedCellIds = useMemo(() => {
    const set = new Set()
    conflicts.forEach((c) => {
      ;(c.affected_cells || []).forEach((cid) => set.add(cid))
    })
    return set
  }, [conflicts])

  const actionsByCell = useMemo(() => {
    const map = {}
    proposedActions.forEach((a) => {
      if (!map[a.target_cell_id]) map[a.target_cell_id] = []
      map[a.target_cell_id].push(a)
    })
    return map
  }, [proposedActions])

  const toSvg = (cell) => ({
    cx: (cell.x / 100) * 480 + 10,
    cy: (cell.y / 100) * 375 + 15,
  })

  const neighborEdges = useMemo(() => {
    const seen = new Set()
    const edges = []
    cells.forEach((c) => {
      ;(c.neighbors || []).forEach((nbId) => {
        const key = [c.id, nbId].sort().join('--')
        if (!seen.has(key) && cellById[nbId]) {
          seen.add(key)
          edges.push([c, cellById[nbId]])
        }
      })
    })
    return edges
  }, [cells, cellById])

  const selectedCell = cellById[selectedCellId] || cells[0] || null

  return (
    <section className="flex flex-col h-full bg-white dark:bg-[#1E293B]/80 border border-slate-200 dark:border-slate-700/70 rounded-xl overflow-hidden shadow-sm dark:shadow-lg">
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-700/70 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-[#0082F0]" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-800 dark:text-slate-200">
            5G Cluster Topology (10 Sectors)
          </h2>
        </div>
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
          {cells.filter((c) => c.sleep_state).length} Sleep / {cells.length} Total
        </span>
      </div>

      {/* Legend */}
      <div className="px-3 py-1.5 bg-slate-50/70 dark:bg-slate-900/30 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-600 dark:text-slate-300">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-[#10B981]" /> Nominal
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-[#0082F0]" /> URLLC
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-[#F59E0B]" /> Congested
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-[#EF4444] animate-pulse" /> Conflict
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-slate-500" /> Sleep
        </span>
      </div>

      {/* Interactive Hex Map */}
      <div className="flex-1 min-h-0 relative p-2 flex items-center justify-center bg-slate-50 dark:bg-[#0B192C]/60">
        <svg viewBox="0 0 500 400" className="w-full h-full select-none">
          <defs>
            <marker
              id="offload-arrow"
              markerWidth="7"
              markerHeight="7"
              refX="6"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 7 3.5, 0 7" fill="#0284C7" />
            </marker>
          </defs>

          {/* GeoZone backdrops */}
          {ZONE_BOXES.map((z) => (
            <g key={z.name}>
              <rect
                x={z.x}
                y={z.y}
                width={z.w}
                height={z.h}
                rx={12}
                fill={`${z.color}${isDark ? '0D' : '12'}`}
                stroke={`${z.color}${isDark ? '38' : '55'}`}
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text
                x={z.x + 8}
                y={z.y + 14}
                fill={z.color}
                fontSize="8.5"
                fontWeight="700"
                letterSpacing="0.08em"
                opacity="0.9"
              >
                {z.name}
              </text>
            </g>
          ))}

          {/* Xn Neighbor Adjacency Lines */}
          {neighborEdges.map(([a, b]) => {
            const p1 = toSvg(a)
            const p2 = toSvg(b)
            return (
              <line
                key={`${a.id}-${b.id}`}
                x1={p1.cx}
                y1={p1.cy}
                x2={p2.cx}
                y2={p2.cy}
                stroke={isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(100, 116, 139, 0.28)'}
                strokeWidth="1.2"
              />
            )
          })}

          {/* Active Handover Offload Vectors */}
          {proposedActions
            .filter(
              (a) =>
                a.action_type === 'HANDOVER_OFFLOAD' &&
                a.secondary_cell_id &&
                a.decision !== 'REJECTED' &&
                cellById[a.target_cell_id] &&
                cellById[a.secondary_cell_id]
            )
            .map((a) => {
              const p1 = toSvg(cellById[a.target_cell_id])
              const p2 = toSvg(cellById[a.secondary_cell_id])
              return (
                <line
                  key={`mlb-${a.id}`}
                  x1={p1.cx}
                  y1={p1.cy}
                  x2={p2.cx}
                  y2={p2.cy}
                  stroke="#0284C7"
                  strokeWidth="2.2"
                  strokeDasharray="5 3"
                  markerEnd="url(#offload-arrow)"
                />
              )
            })}

          {/* 10 Hexagonal 5G Cell Sectors */}
          {cells.map((cell) => {
            const { cx, cy } = toSvg(cell)
            const hasConflictTouch = conflictedCellIds.has(cell.id)
            const style = STATUS_STYLES[cell.status] || STATUS_STYLES.nominal
            const isSelected = selectedCell?.id === cell.id
            const cellActions = actionsByCell[cell.id] || []

            return (
              <g
                key={cell.id}
                className="cursor-pointer transition-transform"
                onClick={() => onSelectCell?.(cell.id)}
              >
                {/* Pulsing conflict halo */}
                {(cell.status === 'conflict' || hasConflictTouch) && (
                  <polygon
                    points={hexPoints(cx, cy, 34)}
                    fill="none"
                    stroke="#EF4444"
                    strokeWidth="1.6"
                    opacity="0.75"
                    className="animate-pulse"
                  />
                )}

                {/* Selection ring */}
                {isSelected && (
                  <polygon
                    points={hexPoints(cx, cy, 33)}
                    fill="none"
                    stroke={isDark ? '#FFFFFF' : '#0F172A'}
                    strokeWidth="1.6"
                    strokeDasharray="3 2"
                  />
                )}

                {/* Main Cell Hex */}
                <polygon
                  points={hexPoints(cx, cy, 27)}
                  fill={isDark ? style.fillDark : style.fillLight}
                  stroke={style.stroke}
                  strokeWidth={isSelected ? 2.6 : 2}
                  strokeDasharray={cell.sleep_state ? '4 3' : undefined}
                />

                {/* Cell ID */}
                <text
                  x={cx}
                  y={cy - 5}
                  textAnchor="middle"
                  fill={isDark ? '#F8FAFC' : '#0F172A'}
                  fontSize="9.5"
                  fontWeight="700"
                >
                  {cell.id.replace('CELL-', 'C')}
                </text>

                {/* PRB Load or SLEEP */}
                <text
                  x={cx}
                  y={cy + 8}
                  textAnchor="middle"
                  fill={
                    cell.sleep_state
                      ? isDark
                        ? '#94A3B8'
                        : '#475569'
                      : isDark
                      ? '#E2E8F0'
                      : '#1E293B'
                  }
                  fontSize="9"
                  fontFamily="monospace"
                  fontWeight="600"
                >
                  {cell.sleep_state ? 'SLEEP' : `${Math.round(cell.prb_load_pct)}%`}
                </text>

                {/* Action indicator badge */}
                {cellActions.length > 0 && (
                  <g transform={`translate(${cx + 16}, ${cy - 20})`}>
                    <circle
                      r="7.5"
                      fill={
                        cellActions.some((a) => a.decision === 'REJECTED')
                          ? '#EF4444'
                          : cellActions.some((a) => a.decision === 'APPROVED')
                          ? '#10B981'
                          : '#F59E0B'
                      }
                      stroke={isDark ? '#0B192C' : '#FFFFFF'}
                      strokeWidth="1.5"
                    />
                    <text
                      y="3"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="8"
                      fontWeight="800"
                    >
                      {cellActions.length}
                    </text>
                  </g>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      {/* Selected Cell Inspector Footer */}
      {selectedCell && (
        <div className="p-3 border-t border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-slate-900/70">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  {selectedCell.id}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[155px]">
                  {selectedCell.name}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                {selectedCell.zone} • {selectedCell.frequency_band} • PCI {selectedCell.pci}
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border flex items-center gap-1 ${
                (STATUS_STYLES[selectedCell.status] || STATUS_STYLES.nominal).badgeBg
              }`}
            >
              {selectedCell.status === 'protected' && <ShieldCheck className="w-3 h-3" />}
              {selectedCell.status === 'sleeping' && <Moon className="w-3 h-3" />}
              {(selectedCell.status === 'conflict' || selectedCell.status === 'congested') && (
                <AlertTriangle className="w-3 h-3" />
              )}
              {(STATUS_STYLES[selectedCell.status] || STATUS_STYLES.nominal).label}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5 text-center">
            <div className="bg-white dark:bg-slate-800/80 rounded px-1.5 py-1 border border-slate-200 dark:border-slate-700/50">
              <div className="text-[9px] text-slate-500 dark:text-slate-400 uppercase">PRB Load</div>
              <div className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100">
                {selectedCell.prb_load_pct}%
              </div>
            </div>
            <div className="bg-white dark:bg-slate-800/80 rounded px-1.5 py-1 border border-slate-200 dark:border-slate-700/50">
              <div className="text-[9px] text-slate-500 dark:text-slate-400 uppercase">SINR</div>
              <div className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100">
                {selectedCell.sinr_db} dB
              </div>
            </div>
            <div className="bg-white dark:bg-slate-800/80 rounded px-1.5 py-1 border border-slate-200 dark:border-slate-700/50">
              <div className="text-[9px] text-slate-500 dark:text-slate-400 uppercase">Latency</div>
              <div
                className={`text-xs font-mono font-semibold ${
                  selectedCell.latency_ms > 15
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {selectedCell.latency_ms} ms
              </div>
            </div>
            <div className="bg-white dark:bg-slate-800/80 rounded px-1.5 py-1 border border-slate-200 dark:border-slate-700/50">
              <div className="text-[9px] text-slate-500 dark:text-slate-400 uppercase flex items-center justify-center gap-0.5">
                <Zap className="w-2.5 h-2.5 text-amber-500" /> Power
              </div>
              <div className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100">
                {Math.round(selectedCell.energy_watts)} W
              </div>
            </div>
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <Activity className="w-3 h-3 text-[#0082F0]" />
              Slices: {(selectedCell.slices || []).join(', ')}
            </span>
            <span className="font-mono">
              TX {selectedCell.tx_power_dbm} dBm / Tilt {selectedCell.tilt_deg}°
            </span>
          </div>
        </div>
      )}
    </section>
  )
}
