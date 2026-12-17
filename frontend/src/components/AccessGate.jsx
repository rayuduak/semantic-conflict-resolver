import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { RadioTower, ShieldCheck, Loader2, AlertCircle, RefreshCw } from 'lucide-react'

// Exported so other components (e.g. the Sign Out menu item) clear the
// same keys this gate checks, instead of duplicating the literals.
export const STORAGE_KEY = 'smo_demo_access'
export const USER_KEY = 'smo_demo_user'

/** Revoke demo access. The caller reloads to re-render the gate. */
export function clearDemoAccess() {
  try {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(USER_KEY)
  } catch {
    /* storage unavailable — a reload still re-gates the session */
  }
}

/**
 * Free / consumer mail providers rejected in favour of a work address.
 *
 * Matched against the full domain and its registrable parent, so
 * "gmail.com" also rejects "mail.gmail.com", and the country variants
 * ("yahoo.co.uk", "hotmail.fr") are caught by the endsWith check below
 * without needing an entry each.
 */
const BLOCKED_EMAIL_DOMAINS = [
  // Google
  'gmail.com', 'googlemail.com',
  // Yahoo
  'yahoo.com', 'ymail.com', 'rocketmail.com',
  // Microsoft
  'outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'passport.com',
  // Apple
  'icloud.com', 'me.com', 'mac.com',
  // Privacy-focused consumer mail
  'proton.me', 'protonmail.com', 'pm.me', 'tutanota.com', 'tuta.io',
  'hushmail.com', 'fastmail.com',
  // Other large consumer providers
  'aol.com', 'gmx.com', 'gmx.net', 'gmx.de', 'mail.com', 'mail.ru',
  'yandex.com', 'yandex.ru', 'zoho.com', 'inbox.com', 'rediffmail.com',
  'qq.com', '163.com', '126.com', 'naver.com', 'daum.net',
  // Disposable / throwaway
  'mailinator.com', 'guerrillamail.com', '10minutemail.com', 'tempmail.com',
  'temp-mail.org', 'throwawaymail.com', 'yopmail.com', 'trashmail.com',
  'sharklasers.com', 'getnada.com', 'dispostable.com', 'maildrop.cc',
  'fakeinbox.com', 'mailnesia.com', 'spamgourmet.com', 'moakt.com',
  'emailondeck.com', 'burnermail.io', 'mohmal.com',
]

/**
 * True when the address belongs to a free, consumer or disposable
 * provider. Compares the domain and every parent suffix, so
 * "foo.gmail.com" is caught alongside "gmail.com", and a trailing-dot
 * match handles country variants such as "yahoo.co.uk".
 */
function isBlockedEmailDomain(email) {
  const domain = email.split('@').pop()?.toLowerCase().trim()
  if (!domain) return false

  return BLOCKED_EMAIL_DOMAINS.some((blocked) => {
    if (domain === blocked) return true
    // Subdomain of a blocked domain, e.g. mail.gmail.com
    if (domain.endsWith('.' + blocked)) return true
    // Country variant: yahoo.co.uk, hotmail.fr, live.com.au …
    const brand = blocked.split('.')[0]
    if (domain === brand || domain.startsWith(brand + '.')) return true
    return false
  })
}

/**
 * Build a small arithmetic challenge.
 *
 * This deters naive bots and accidental traffic. It is not a security
 * control: the answer is computed client-side and anyone reading the
 * bundle can defeat it. The gate exists to capture visitor details and
 * slow drive-by access, not to protect the dashboard.
 */
function makeChallenge() {
  const ops = [
    () => {
      const a = 3 + Math.floor(Math.random() * 9)
      const b = 2 + Math.floor(Math.random() * 8)
      return { text: `${a} + ${b}`, answer: a + b }
    },
    () => {
      const a = 11 + Math.floor(Math.random() * 10)
      const b = 2 + Math.floor(Math.random() * 8)
      return { text: `${a} − ${b}`, answer: a - b }
    },
    () => {
      const a = 2 + Math.floor(Math.random() * 7)
      const b = 2 + Math.floor(Math.random() * 7)
      return { text: `${a} × ${b}`, answer: a * b }
    },
  ]
  return ops[Math.floor(Math.random() * ops.length)]()
}

// Encode as application/x-www-form-urlencoded for Netlify Forms.
function encodeForm(data) {
  return Object.keys(data)
    .map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(data[k]))
    .join('&')
}

export default function AccessGate({ children }) {
  const [unlocked, setUnlocked] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'granted'
    } catch {
      return false
    }
  })

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [organization, setOrganization] = useState('')
  const [botField, setBotField] = useState('')
  const [answer, setAnswer] = useState('')
  const [challenge, setChallenge] = useState(() => makeChallenge())
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const year = useMemo(() => new Date().getFullYear(), [])

  useEffect(() => {
    if (unlocked) return
    document.title = 'Sign in — Ericsson SMO Resolver'
  }, [unlocked])

  const newChallenge = useCallback(() => {
    setChallenge(makeChallenge())
    setAnswer('')
  }, [])

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault()
      setError('')

      const trimmedName = name.trim()
      const trimmedEmail = email.trim()

      if (trimmedName.length < 2) {
        setError('Please enter your full name.')
        return
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
        setError('Please enter a valid email address.')
        return
      }
      if (isBlockedEmailDomain(trimmedEmail)) {
        setError(
          'Please use your work or organization email address. Free providers such as Gmail, Yahoo and Outlook are not accepted.'
        )
        return
      }
      if (answer.trim() === '') {
        setError('Please answer the verification question.')
        return
      }
      if (Number(answer) !== challenge.answer) {
        setError('That answer is not correct. Here is a new question.')
        newChallenge()
        return
      }
      // Honeypot: real users never see or fill this field.
      if (botField) {
        setError('Submission rejected.')
        return
      }

      setSubmitting(true)
      try {
        await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: encodeForm({
            'form-name': 'demo-access',
            name: trimmedName,
            email: trimmedEmail,
            organization: organization.trim(),
            'bot-field': '',
          }),
        })
      } catch {
        // Never block access on a failed notification. The visitor
        // should not be stranded because the form endpoint is down
        // (it does not exist at all under `vite dev`, for instance).
      } finally {
        try {
          localStorage.setItem(STORAGE_KEY, 'granted')
          localStorage.setItem(USER_KEY, trimmedName)
        } catch {
          /* private browsing — access is still granted for this session */
        }
        setSubmitting(false)
        setUnlocked(true)
      }
    },
    [name, email, organization, answer, challenge, botField, newChallenge]
  )

  if (unlocked) return children

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-100 dark:bg-[#0B192C] px-4 py-10">
      <div className="w-full max-w-[460px]">
        {/* Brand */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-[#0082F0]/15 border border-[#0082F0]/60 flex items-center justify-center shrink-0">
            <RadioTower className="w-6 h-6 text-[#0082F0]" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
              Autonomous RAN Semantic Conflict Resolver
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ericsson EIAP / SMO &mdash; Proof of Concept
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          name="demo-access"
          method="POST"
          data-netlify="true"
          netlify-honeypot="bot-field"
          className="bg-white dark:bg-[#1E293B] border border-slate-300 dark:border-slate-700 rounded-2xl shadow-xl p-6 space-y-4"
        >
          <input type="hidden" name="form-name" value="demo-access" />

          {/* Honeypot — hidden from humans, tempting to bots. */}
          <p className="hidden" aria-hidden="true">
            <label>
              Leave this field empty
              <input
                type="text"
                name="bot-field"
                tabIndex={-1}
                autoComplete="off"
                value={botField}
                onChange={(e) => setBotField(e.target.value)}
              />
            </label>
          </p>

          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Request demo access</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              Tell us who you are and we&rsquo;ll open the live command center.
            </p>
          </div>

          {/* Name */}
          <div className="space-y-1.5">
            <label htmlFor="ag-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Full name <span className="text-red-500">*</span>
            </label>
            <input
              id="ag-name"
              name="name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jane Doe"
              className="w-full px-3 py-2 rounded-lg text-sm bg-slate-50 dark:bg-[#0B192C] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#0082F0]/60 focus:border-[#0082F0]"
            />
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label htmlFor="ag-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Work email <span className="text-red-500">*</span>
            </label>
            <input
              id="ag-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane.doe@yourcompany.com"
              className="w-full px-3 py-2 rounded-lg text-sm bg-slate-50 dark:bg-[#0B192C] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#0082F0]/60 focus:border-[#0082F0]"
            />
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Work address required &mdash; Gmail, Yahoo, Outlook and similar are not accepted.
            </p>
          </div>

          {/* Organization (optional) */}
          <div className="space-y-1.5">
            <label htmlFor="ag-org" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Organization <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              id="ag-org"
              name="organization"
              type="text"
              autoComplete="organization"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="Ericsson"
              className="w-full px-3 py-2 rounded-lg text-sm bg-slate-50 dark:bg-[#0B192C] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#0082F0]/60 focus:border-[#0082F0]"
            />
          </div>

          {/* Human verification */}
          <div className="space-y-1.5">
            <label htmlFor="ag-captcha" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Human verification <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-2">
              <div className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B192C] border border-slate-300 dark:border-slate-700 font-mono text-sm font-bold text-slate-800 dark:text-sky-300 select-none whitespace-nowrap">
                {challenge.text} =
              </div>
              <input
                id="ag-captcha"
                type="text"
                inputMode="numeric"
                required
                autoComplete="off"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="?"
                className="w-20 px-3 py-2 rounded-lg text-sm text-center font-mono bg-slate-50 dark:bg-[#0B192C] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0082F0]/60 focus:border-[#0082F0]"
              />
              <button
                type="button"
                onClick={newChallenge}
                title="New question"
                className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800/70 rounded-lg px-3 py-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full px-4 py-2.5 rounded-lg bg-[#0082F0] hover:bg-sky-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Opening&hellip;
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" /> Enter command center
              </>
            )}
          </button>

          <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed text-center">
            This is a demonstration environment. Details are used only to track demo
            interest and are not shared.
          </p>
        </form>

        <p className="text-[11px] text-slate-400 dark:text-slate-600 text-center mt-5">
          &copy; {year} &middot; Developed by Rayudu Addagarla
        </p>
      </div>
    </div>
  )
}
