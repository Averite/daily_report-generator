'use client'

import { useState, useCallback } from 'react'
import ReportForm from '@/components/ReportForm'
import ReportResult from '@/components/ReportResult'
import HistoryPanel from '@/components/HistoryPanel'
import { saveEntry, loadHistory, deleteEntry } from '@/lib/storage'
import type { ReportInput, HistoryEntry } from '@/lib/types'

export default function Home() {
  const [loading, setLoading] = useState(false)
  const [output, setOutput] = useState('')
  const [lastInput, setLastInput] = useState<ReportInput | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory())
  const [historyOpen, setHistoryOpen] = useState(false)
  const [error, setError] = useState('')

  const generate = useCallback(async (input: ReportInput) => {
    setLoading(true)
    setError('')
    setLastInput(input)
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? '生成に失敗しました')
      setOutput(data.output)
      const entry: HistoryEntry = {
        id: String(Date.now()),
        createdAt: new Date().toISOString(),
        workDate: input.workDate,
        output: data.output,
      }
      saveEntry(entry)
      setHistory(loadHistory())
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成に失敗しました')
    } finally {
      setLoading(false)
    }
  }, [])

  function handleRegenerate() {
    if (lastInput) generate(lastInput)
  }

  function handleSelectHistory(entry: HistoryEntry) {
    setOutput(entry.output)
    setHistoryOpen(false)
  }

  function handleDeleteHistory(id: string) {
    deleteEntry(id)
    setHistory(loadHistory())
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-800/80 px-6 py-4 flex items-center justify-between backdrop-blur-sm bg-gray-950/90 sticky top-0 z-10">
        <div>
          <h1 className="text-base font-bold text-white tracking-tight">日報ジェネレーター</h1>
          <p className="text-[11px] text-gray-600 mt-0.5">AI 自動日報生成ツール</p>
        </div>
        <button
          onClick={() => setHistoryOpen(!historyOpen)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>履歴</span>
          {history.length > 0 && (
            <span className="text-xs bg-indigo-900/60 text-indigo-300 rounded-full px-1.5 py-0.5 leading-none">
              {history.length}
            </span>
          )}
        </button>
      </header>

      {/* History drawer */}
      {historyOpen && (
        <div className="border-b border-gray-800 bg-gray-900/60 px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">履歴</span>
            <button
              onClick={() => setHistoryOpen(false)}
              className="text-xs text-gray-600 hover:text-gray-400 transition-colors"
            >
              閉じる ✕
            </button>
          </div>
          <div className="max-h-48 overflow-y-auto">
            <HistoryPanel
              history={history}
              onSelect={handleSelectHistory}
              onDelete={handleDeleteHistory}
            />
          </div>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="mx-6 mt-4 px-4 py-2.5 rounded-lg bg-red-900/30 border border-red-800/50 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Main split layout */}
      <main className="flex-1 flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-gray-800">
        {/* Left: Form */}
        <section className="lg:w-[400px] xl:w-[440px] flex-shrink-0 p-6 overflow-y-auto">
          <ReportForm onSubmit={generate} loading={loading} />
        </section>

        {/* Right: Result */}
        <section className="flex-1 p-6 overflow-y-auto">
          <ReportResult output={output} loading={loading} onRegenerate={handleRegenerate} />
        </section>
      </main>
    </div>
  )
}
