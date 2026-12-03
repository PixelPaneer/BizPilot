import { useCallback, useEffect, useRef, useState } from 'react'
import { CircleAlert, RefreshCw, Send, Sparkles } from 'lucide-react'
import {
  SUPPORTED_PERIODS,
  askInsightsQuestion,
  getDashboardInsights,
} from '../../utils/insightsApi'
import { Card, CardHeader } from '../sales/SalesUI'

const MAX_QUESTION = 500
const SUGGESTIONS = [
  'Which products earned the most revenue?',
  'What is selling slowly and what should I do?',
  'How does revenue compare to the previous period?',
]

function InsightList({ insights }) {
  if (!insights?.length) return null
  return (
      <ul className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {insights.map((item, index) => (
        <li key={index} className="ai-tile flex flex-col gap-4 rounded-2xl p-6">
          <h3 className="sales-heading text-base font-semibold">{item.title}</h3>
          <p className="sales-text text-sm leading-relaxed">{item.observation}</p>
          <div className="ai-tip mt-auto rounded-xl px-4 py-3">
            <p className="ai-tip-label text-[11px] font-semibold uppercase tracking-wide">
              Suggestion
            </p>
            <p className="sales-heading mt-1 text-sm leading-relaxed">{item.recommendation}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

function Answer({ result }) {
  return (
    <div>
      <p className="sales-heading text-[15px] leading-relaxed">{result.summary}</p>
      <InsightList insights={result.insights} />
      {result.used_fallback && (
            <p className="sales-heading max-w-3xl whitespace-pre-line text-base leading-8">{result.summary}</p>
      )}
    </div>
  )
}

function ErrorNote({ message, onRetry }) {
  return (
    <div className="ai-error flex flex-wrap items-center gap-3 rounded-2xl p-4 text-sm">
      <CircleAlert className="h-4 w-4 shrink-0" />
      <span className="min-w-0 flex-1">{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="font-semibold underline">
          Try again
        </button>
      )}
    </div>
  )
}

function Skeleton() {
  return (
    <div className="animate-pulse space-y-3" aria-busy="true">
      <div className="ai-skeleton h-4 w-3/4 rounded" />
      <div className="ai-skeleton h-4 w-1/2 rounded" />
      <div className="grid gap-3 md:grid-cols-2">
        <div className="ai-skeleton h-24 rounded-2xl" />
        <div className="ai-skeleton h-24 rounded-2xl" />
      </div>
    </div>
  )
}

export default function AiInsights({ period }) {
  const supported = SUPPORTED_PERIODS.includes(period)
  const cache = useRef(new Map())
  const dashboardRequest = useRef(0)
  const questionRequest = useRef(0)

  const [dashboard, setDashboard] = useState({ status: 'idle', data: null, error: '' })
  const [question, setQuestion] = useState('')
  const [qa, setQa] = useState({ status: 'idle', asked: '', data: null, error: '' })

  const loadDashboard = useCallback(
    async (force = false) => {
      if (!supported) return
      if (!force && cache.current.has(period)) {
        setDashboard({ status: 'done', data: cache.current.get(period), error: '' })
        return
      }
      const id = ++dashboardRequest.current
      setDashboard({ status: 'loading', data: null, error: '' })
      try {
        const data = await getDashboardInsights(period)
        if (id !== dashboardRequest.current) return
        cache.current.set(period, data)
        setDashboard({ status: 'done', data, error: '' })
      } catch (err) {
        if (id !== dashboardRequest.current) return
        setDashboard({ status: 'error', data: null, error: err.message })
      }
    },
    [period, supported]
  )

  // Load when the page opens and whenever the page's date range changes.
  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const ask = async (text) => {
    const asked = text.trim()
    if (!asked || !supported) return
    const id = ++questionRequest.current
    setQa({ status: 'loading', asked, data: null, error: '' })
    try {
      const data = await askInsightsQuestion(asked)
      if (id !== questionRequest.current) return
      setQa({ status: 'done', asked, data, error: '' })
    } catch (err) {
      if (id !== questionRequest.current) return
      setQa({ status: 'error', asked, data: null, error: err.message })
    }
  }

  const onSubmit = (event) => {
    event.preventDefault()
    ask(question)
  }

  const busy = qa.status === 'loading'

  return (
    <Card>
      <CardHeader
        icon={Sparkles}
        title="AI Business Insights"
        subtitle="Explained from your sales data for the selected period."
        action={
          supported && (
            <button
              type="button"
              onClick={() => loadDashboard(true)}
              disabled={dashboard.status === 'loading'}
              className="ai-outline-btn inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${dashboard.status === 'loading' ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
          )
        }
      />

      {!supported ? (
        <p className="sales-muted text-sm">
          AI insights are available for the preset ranges (7, 30, 90 days or this month). Pick one
          above to see them.
        </p>
      ) : (
        <>
          {dashboard.status === 'loading' && <Skeleton />}
          {dashboard.status === 'error' && (
            <ErrorNote message={dashboard.error} onRetry={() => loadDashboard(true)} />
          )}
          {dashboard.status === 'done' && <Answer result={dashboard.data} />}

          <div className="sales-border-top mt-10 border-t pt-8">
            <h3 className="sales-heading text-sm font-semibold">Ask about your business</h3>
            <form onSubmit={onSubmit} className="mt-4 flex gap-3">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                maxLength={MAX_QUESTION}
                placeholder="e.g. Which category should I stock more of?"
                className="ai-input min-w-0 flex-1 rounded-xl px-4 py-3 text-sm"
              />
              <button
                type="submit"
                disabled={busy || !question.trim()}
                className="ai-primary-btn inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                Ask
              </button>
            </form>

            <div className="mt-4 flex flex-wrap gap-3">
              {SUGGESTIONS.map((text) => (
                <button
                  key={text}
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setQuestion(text)
                    ask(text)
                  }}
                  className="ai-chip rounded-full px-4 py-2 text-xs font-medium disabled:opacity-50"
                >
                  {text}
                </button>
              ))}
            </div>

            {qa.status !== 'idle' && (
              <div className="ai-tile mt-6 rounded-2xl p-6">
                <p className="sales-muted mb-4 text-xs font-medium">You asked: {qa.asked}</p>
                {qa.status === 'loading' && <Skeleton />}
                {qa.status === 'error' && (
                  <ErrorNote message={qa.error} onRetry={() => ask(qa.asked)} />
                )}
                {qa.status === 'done' && <Answer result={qa.data} />}
              </div>
            )}
          </div>
        </>
      )}
    </Card>
  )
}