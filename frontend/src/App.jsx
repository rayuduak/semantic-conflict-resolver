import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  ShieldCheck,
  ShieldAlert,
  RotateCcw,
  Wifi,
  WifiOff,
  RadioTower,
  BookOpen,
} from 'lucide-react'
import NetworkHexMap from './components/NetworkHexMap.jsx'
import OntologyGraph from './components/OntologyGraph.jsx'
import ReasoningPanel from './components/ReasoningPanel.jsx'
import BusinessExplainerModal from './components/BusinessExplainerModal.jsx'
import BusinessPitchModal from './components/BusinessPitchModal.jsx'
import WhyOntologyModal from './components/WhyOntologyModal.jsx'
import UserMenu from './components/UserMenu.jsx'

const API_BASE =
  import.meta.env.VITE_API_URL ||
  `http://${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}:8000`

const WS_BASE = API_BASE.replace(/^http/, 'ws')

const DEFAULT_SCENARIOS = [
  { id: 'normal_ops', name: 'Normal Urban Ops' },
  { id: 'stadium_spike', name: 'Stadium Event Surge' },
  { id: 'night_energy_save', name: 'Night Energy Save' },
  { id: 'hospital_emergency', name: 'Hospital Emergency' },
]

export default function App() {
  const [telemetry, setTelemetry] = useState(null)
  const [wsConnected, setWsConnected] = useState(false)
  const [selectedCellId, setSelectedCellId] = useState('CELL-04')
  const [focusMode, setFocusMode] = useState('active') // 'active' | 'cell'
  const [focusedSubgraph, setFocusedSubgraph] = useState(null)
  const [busyAction, setBusyAction] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [pitchOpen, setPitchOpen] = useState(false)
  const [whyOntologyOpen, setWhyOntologyOpen] = useState(false)
  const [autoFocusOnClick, setAutoFocusOnClick] = useState(false)

  // Theme preference: 'light' (default) | 'dark' | 'auto'
  const [themePreference, setThemePreference] = useState(() => {
    try {
      return localStorage.getItem('smo_theme') || 'light'
    } catch {
      return 'light'
    }
  })
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  )

  const wsRef = useRef(null)
  const reconnectTimer = useRef(null)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e) => setSystemPrefersDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const resolvedTheme =
    themePreference === 'auto'
      ? systemPrefersDark
        ? 'dark'
        : 'light'
      : themePreference
  const isDark = resolvedTheme === 'dark'

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    document.documentElement.dataset.theme = resolvedTheme
    try {
      localStorage.setItem('smo_theme', themePreference)
    } catch {
      // Ignore storage failures
    }
  }, [isDark, resolvedTheme, themePreference])

  const fetchInitialState = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/state`)
      if (res.ok) {
        const data = await res.json()
        setTelemetry(data)
      }
    } catch {
      // Handled by WebSocket reconnect status indicator
    }
  }, [])

  const fetchFocusedSubgraph = useCallback(async (cellId) => {
    if (!cellId) return
    try {
      const res = await fetch(
        `${API_BASE}/api/graph/subgraph?focus_node_id=${encodeURIComponent(cellId)}&hops=2`
      )
      if (res.ok) {
        const data = await res.json()
        setFocusedSubgraph(data)
      }
    } catch {
      // Ignore transient errors
    }
  }, [])

  useEffect(() => {
    fetchInitialState()

    let unmounted = false
    function connect() {
      if (unmounted) return
      const ws = new WebSocket(`${WS_BASE}/ws/telemetry`)
      wsRef.current = ws

      ws.onopen = () => {
        if (!unmounted) setWsConnected(true)
      }

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data)
          if (!unmounted) setTelemetry(payload)
        } catch {
          // Ignore malformed frame
        }
      }

      ws.onclose = () => {
        if (!unmounted) setWsConnected(false)
        reconnectTimer.current = setTimeout(connect, 2000)
      }

      ws.onerror = () => {
        ws.close()
      }
    }

    connect()
    return () => {
      unmounted = true
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
      if (wsRef.current) wsRef.current.close()
    }
  }, [fetchInitialState])

  useEffect(() => {
    if (focusMode === 'cell' && selectedCellId) {
      fetchFocusedSubgraph(selectedCellId)
    }
  }, [focusMode, selectedCellId, telemetry?.tick, fetchFocusedSubgraph])

  const handleSwitchScenario = async (scenarioId) => {
    setBusyAction(true)
    try {
      const res = await fetch(`${API_BASE}/api/scenario`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario: scenarioId }),
      })
      if (res.ok) {
        setTelemetry(await res.json())
      }
    } finally {
      setBusyAction(false)
    }
  }

  const handleToggleCoordinator = async () => {
    if (!telemetry) return
    setBusyAction(true)
    try {
      const res = await fetch(`${API_BASE}/api/coordinator/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !telemetry.coordinator_enabled }),
      })
      if (res.ok) {
        setTelemetry(await res.json())
      }
    } finally {
      setBusyAction(false)
    }
  }

  const handleReset = async () => {
    setBusyAction(true)
    try {
      const res = await fetch(`${API_BASE}/api/reset`, { method: 'POST' })
      if (res.ok) {
        setTelemetry(await res.json())
      }
    } finally {
      setBusyAction(false)
    }
  }

  const scenarios = telemetry?.available_scenarios || DEFAULT_SCENARIOS
  const activeScenarioId = telemetry?.scenario?.id || 'stadium_spike'
  const coordinatorEnabled = telemetry?.coordinator_enabled ?? true

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-slate-100 dark:bg-[#0B192C] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Bar: SMO Branding, Scenario Switcher, Conflict Resolution Toggle, Theme & User */}
      <header className="shrink-0 px-4 py-2.5 bg-white dark:bg-[#0F223D] border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2.5 shadow-sm dark:shadow-md">
        {/* Brand & Connection */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#0082F0]/15 dark:bg-[#0082F0]/20 border border-[#0082F0]/50 flex items-center justify-center">
            <RadioTower className="w-5 h-5 text-[#0082F0]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                Ericsson Autonomous RAN Semantic Conflict Resolver
              </h1>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono border ${
                  wsConnected
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/40'
                    : 'bg-red-100 text-red-700 border-red-300 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/40'
                }`}
              >
                {wsConnected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                {wsConnected ? `LIVE • T${telemetry?.tick ?? 0}` : 'OFFLINE'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              O-RAN Non-RT RIC &amp; TM Forum TMF921 Intent Knowledge Graph Demo
            </p>
          </div>
        </div>

        {/* Scenario Switcher */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#0B192C]/80 p-1 rounded-lg border border-slate-200 dark:border-slate-700/70">
          {scenarios.map((sc) => {
            const active = sc.id === activeScenarioId
            return (
              <button
                key={sc.id}
                type="button"
                disabled={busyAction}
                onClick={() => handleSwitchScenario(sc.id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                  active
                    ? 'bg-[#0082F0] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-800'
                }`}
                title={sc.description}
              >
                {sc.name}
              </button>
            )
          })}
        </div>

        {/* Conflict Resolution Toggle + Guide + Reset + Theme + User */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="px-2.5 py-2 rounded-lg text-xs font-semibold bg-sky-50 dark:bg-slate-800/90 border border-[#0082F0]/50 text-[#0082F0] dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-[#0082F0]/20 flex items-center gap-1.5 transition-colors"
            title="Open executive walkthrough: Raw Tables → Semantic Model → Knowledge Graph → Ontology"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#0082F0]" />
            <span className="hidden md:inline">Data → Ontology Guide</span>
          </button>

          <button
            type="button"
            disabled={busyAction || !telemetry}
            onClick={handleToggleCoordinator}
            className={`px-3 py-2 rounded-lg text-xs font-bold border-2 flex items-center gap-1.5 transition-all shadow-sm ${
              coordinatorEnabled
                ? 'bg-emerald-50 dark:bg-emerald-500/20 border-[#10B981] text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-500/30'
                : 'bg-red-50 dark:bg-red-500/25 border-[#EF4444] text-red-700 dark:text-red-200 hover:bg-red-100 dark:hover:bg-red-500/35 animate-pulse'
            }`}
          >
            {coordinatorEnabled ? (
              <ShieldCheck className="w-4 h-4 text-[#10B981]" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-[#EF4444]" />
            )}
            <span>
              Conflict Resolution:{' '}
              {coordinatorEnabled ? 'ON (Ontology)' : 'OFF (Ping-Pong)'}
            </span>
          </button>

          <button
            type="button"
            disabled={busyAction}
            onClick={handleReset}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 transition-colors"
            title="Reset scenario & KPI counters"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <UserMenu
            userName="Rayudu"
            userRole="SMO Chief Architect"
            wsConnected={wsConnected}
            coordinatorEnabled={coordinatorEnabled}
            themePreference={themePreference}
            resolvedTheme={resolvedTheme}
            onChangeTheme={(nextTheme) => setThemePreference(nextTheme)}
            onOpenGuide={() => setGuideOpen(true)}
            onOpenBusinessPitch={() => setPitchOpen(true)}
            onOpenWhyOntology={() => setWhyOntologyOpen(true)}
            onResetSimulation={handleReset}
            autoFocusOnClick={autoFocusOnClick}
            onToggleAutoFocus={(val) => setAutoFocusOnClick(val)}
          />
        </div>
      </header>

      {/* Main 3-Panel Dashboard Body */}
      <main className="flex-1 min-h-0 p-3 grid grid-cols-12 gap-3">
        {/* Left Panel: 10-cell 5G Cluster Map */}
        <div className="col-span-12 lg:col-span-4 xl:col-span-3 min-h-0">
          <NetworkHexMap
            cells={telemetry?.cells || []}
            proposedActions={telemetry?.proposed_actions || []}
            conflicts={telemetry?.conflicts || []}
            selectedCellId={selectedCellId}
            onSelectCell={(cid) => {
              setSelectedCellId(cid)
              if (autoFocusOnClick) {
                setFocusMode('cell')
              }
            }}
            isDark={isDark}
          />
        </div>

        {/* Center Panel: Live Knowledge Graph */}
        <div className="col-span-12 lg:col-span-4 xl:col-span-5 min-h-0">
          <OntologyGraph
            knowledgeGraph={telemetry?.knowledge_graph}
            focusedSubgraph={focusedSubgraph}
            selectedCellId={selectedCellId}
            focusMode={focusMode}
            onToggleFocusMode={() =>
              setFocusMode((m) => (m === 'active' ? 'cell' : 'active'))
            }
            conflicts={telemetry?.conflicts || []}
            isDark={isDark}
          />
        </div>

        {/* Right Panel: Coordinator Reasoning Trace & 3 KPI Cards */}
        <div className="col-span-12 lg:col-span-4 xl:col-span-4 min-h-0">
          <ReasoningPanel
            kpis={telemetry?.kpis}
            proposedActions={telemetry?.proposed_actions || []}
            reasoningTrace={telemetry?.reasoning_trace || []}
            coordinatorEnabled={coordinatorEnabled}
          />
        </div>
      </main>

      <BusinessExplainerModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        apiBase={API_BASE}
        telemetry={telemetry}
      />

      <BusinessPitchModal
        open={pitchOpen}
        onClose={() => setPitchOpen(false)}
        telemetry={telemetry}
      />

      <WhyOntologyModal
        open={whyOntologyOpen}
        onClose={() => setWhyOntologyOpen(false)}
        telemetry={telemetry}
      />
    </div>
  )
}
