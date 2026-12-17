import React, { useEffect, useRef, useState } from 'react'
import {
  User,
  Settings,
  Info,
  LogOut,
  ChevronDown,
  BookOpen,
  Briefcase,
  Network,
  X,
  ShieldCheck,
  RadioTower,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react'
import { clearDemoAccess } from './AccessGate.jsx'

const THEME_OPTIONS = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'auto', label: 'Auto', icon: Monitor },
]

export default function UserMenu({
  userName = 'Rayudu',
  userRole = 'SMO Chief Architect',
  wsConnected = false,
  coordinatorEnabled = true,
  themePreference = 'light',
  resolvedTheme = 'light',
  onChangeTheme,
  onOpenGuide,
  onOpenBusinessPitch,
  onOpenWhyOntology,
  onResetSimulation,
  autoFocusOnClick = false,
  onToggleAutoFocus,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeModal, setActiveModal] = useState(null) // 'profile' | 'settings' | 'about' | null
  const [signedOutBanner, setSignedOutBanner] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    function handleOutsideClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  const initials = userName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <>
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 hover:border-[#0082F0]/70 transition-colors"
          title={`Logged in as ${userName} • Theme: ${themePreference} (${resolvedTheme})`}
        >
            <div className="relative w-6 h-6 rounded-full bg-[#0082F0] text-white text-[11px] font-bold flex items-center justify-center">
              {initials}
              <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#10B981] border border-white dark:border-[#0F223D]" />
            </div>
            <div className="hidden xl:block text-left leading-tight">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {userName}
              </div>
              <div className="text-[9px] text-slate-500 dark:text-slate-400">Logged in</div>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-500 dark:text-slate-400 transition-transform ${
                menuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl bg-white dark:bg-[#0F223D] border border-slate-200 dark:border-slate-600/80 shadow-2xl z-50 overflow-hidden">
              {/* Signed-in User Header */}
              <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-[#0B192C]/90 border-b border-slate-200 dark:border-slate-700/80">
                <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center justify-between">
                  <span>{userName}</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 text-[9px] font-semibold">
                    ONLINE
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {userRole}
                </div>
              </div>

              {/* Theme Switcher inside Menu */}
              <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-900/40">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Theme
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {THEME_OPTIONS.map((opt) => {
                    const Icon = opt.icon
                    const active = themePreference === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeTheme?.(opt.id)}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 border transition-colors ${
                          active
                            ? 'bg-[#0082F0] text-white border-[#0082F0]'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="py-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    setActiveModal('profile')
                  }}
                  className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                >
                  <User className="w-3.5 h-3.5 text-[#0082F0] dark:text-sky-400" />
                  User Profile
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    setActiveModal('settings')
                  }}
                  className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                >
                  <Settings className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  Settings
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onOpenBusinessPitch?.()
                  }}
                  className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                >
                  <Briefcase className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  Business Pitch
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onOpenWhyOntology?.()
                  }}
                  className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                >
                  <Network className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  Why Ontology
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onOpenGuide?.()
                  }}
                  className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#0082F0]" />
                  Data → Ontology Guide
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    setActiveModal('about')
                  }}
                  className="w-full px-3.5 py-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                >
                  <Info className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  About
                </button>

                <div className="my-1 border-t border-slate-200 dark:border-slate-700/80" />

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    setSignedOutBanner(true)
                    // Clear the AccessGate grant, then reload so the app
                    // remounts and AccessGate shows the login form again.
                    // The brief delay lets the banner render first.
                    setTimeout(() => {
                      clearDemoAccess()
                      window.location.reload()
                    }, 900)
                  }}
                  className="w-full px-3.5 py-2 text-left text-red-600 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50 flex items-center gap-2.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out (Demo Session)
                </button>
              </div>
            </div>
          )}
      </div>

      {/* Transient Sign-Out Notice */}
      {signedOutBanner && (
        <div className="fixed bottom-4 right-4 z-50 px-3.5 py-2 rounded-lg bg-white dark:bg-[#0F223D] border border-[#0082F0] text-xs text-slate-800 dark:text-sky-200 shadow-xl">
          Signing out&hellip; returning to the sign-in page.
        </div>
      )}

      {/* User / Settings / About Modal */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 dark:bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#0F223D] border border-slate-200 dark:border-slate-600/80 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-slate-50 dark:bg-[#0B192C] border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                {activeModal === 'profile' && <User className="w-4 h-4 text-[#0082F0]" />}
                {activeModal === 'settings' && <Settings className="w-4 h-4 text-amber-500" />}
                {activeModal === 'about' && <Info className="w-4 h-4 text-emerald-500" />}
                <span>
                  {activeModal === 'profile' && 'User Profile'}
                  {activeModal === 'settings' && 'NOC Console Settings'}
                  {activeModal === 'about' && 'About Ericsson SMO Resolver'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 text-xs text-slate-700 dark:text-slate-200 space-y-3">
              {activeModal === 'profile' && (
                <>
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#0B192C] border border-slate-200 dark:border-slate-700/70">
                    <div className="w-11 h-11 rounded-full bg-[#0082F0] text-white font-bold text-sm flex items-center justify-center">
                      {initials}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {userName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {userRole}
                      </div>
                      <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                        Role: EIAP / SMO Administrator • Access: Full Control
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                      <div className="text-slate-500 dark:text-slate-400">Telemetry Stream</div>
                      <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                        {wsConnected ? 'WebSocket Live (2s)' : 'Disconnected'}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                      <div className="text-slate-500 dark:text-slate-400">Policy Guard</div>
                      <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                        {coordinatorEnabled ? 'Ontology ON' : 'Ping-Pong OFF'}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {activeModal === 'settings' && (
                <>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B192C] border border-slate-200 dark:border-slate-700/70 space-y-2">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      Appearance Theme
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {THEME_OPTIONS.map((opt) => {
                        const Icon = opt.icon
                        const active = themePreference === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onChangeTheme?.(opt.id)}
                            className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
                              active
                                ? 'bg-[#0082F0] text-white border-[#0082F0]'
                                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0B192C] border border-slate-200 dark:border-slate-700/70 cursor-pointer">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">
                        Auto-Focus 2-Hop Graph on Cell Click
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Automatically switch Knowledge Graph to 2-hop view when clicking a hex cell
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={autoFocusOnClick}
                      onChange={(e) => onToggleAutoFocus?.(e.target.checked)}
                      className="w-4 h-4 accent-[#0082F0]"
                    />
                  </label>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B192C] border border-slate-200 dark:border-slate-700/70 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">
                        Reset Simulation Telemetry
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Clear cumulative SLA &amp; energy counters for the active scenario
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onResetSimulation?.()
                        setActiveModal(null)
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#0082F0] hover:bg-sky-500 text-white font-semibold"
                    >
                      Reset
                    </button>
                  </div>
                </>
              )}

              {activeModal === 'about' && (
                <>
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#0B192C] border border-slate-200 dark:border-slate-700/70">
                    <div className="w-10 h-10 rounded-lg bg-[#0082F0]/15 dark:bg-[#0082F0]/20 border border-[#0082F0]/60 flex items-center justify-center shrink-0">
                      <RadioTower className="w-5 h-5 text-[#0082F0]" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        Autonomous RAN Semantic Conflict Resolver
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Version 1.0.0 • Ericsson EIAP / SMO POC
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Developed by Rayudu Addagarla
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    Demonstrates real-time semantic conflict detection and utility-optimal resolution across competing O-RAN rApps using a TM Forum TMF921 Intent &amp; W3C OWL/Turtle Topology Knowledge Graph.
                  </p>

                  <div className="space-y-1.5 text-[11px] bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
                    <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" /> Standards &amp; Stack
                    </div>
                    <div className="text-slate-600 dark:text-slate-300">
                      • Standards: TM Forum TMF921 v5.0, O-RAN R1, W3C RDF/OWL
                    </div>
                    <div className="text-slate-600 dark:text-slate-300">
                      • Backend: Python, FastAPI, WebSockets, NetworkX
                    </div>
                    <div className="text-slate-600 dark:text-slate-300">
                      • Frontend: React 18, Vite, Tailwind CSS, React Flow
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
