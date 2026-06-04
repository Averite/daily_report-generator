'use client'

import { useState } from 'react'
import type { ReportInput } from '@/lib/types'

interface Props {
  onSubmit: (input: ReportInput) => void
  loading: boolean
}

function todayDisplayString(): string {
  const d = new Date()
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`
}

function toInputDate(display: string): string {
  const [y, m, d] = display.split('/')
  return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
}

function fromInputDate(value: string): string {
  const [y, m, d] = value.split('-')
  return `${y}/${parseInt(m)}/${parseInt(d)}`
}

const inputClass =
  'w-full rounded-lg bg-gray-800/60 border border-gray-700 px-3 py-2 text-gray-100 placeholder-gray-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors'

const labelClass = 'block text-xs font-medium text-gray-400 mb-1.5 tracking-wide uppercase'

export default function ReportForm({ onSubmit, loading }: Props) {
  const [workDate, setWorkDate] = useState(todayDisplayString())
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [workContent, setWorkContent] = useState('')
  const [impressions, setImpressions] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSubmit({ workDate, startTime, endTime, workContent, impressions })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div>
        <label className={labelClass}>業務日</label>
        <input
          type="date"
          className={inputClass}
          value={toInputDate(workDate)}
          onChange={(e) => setWorkDate(fromInputDate(e.target.value))}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>開始時刻</label>
          <input
            type="time"
            className={inputClass}
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
          />
        </div>
        <div>
          <label className={labelClass}>終了時刻</label>
          <input
            type="time"
            className={inputClass}
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            required
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>業務内容</label>
        <textarea
          className={`${inputClass} resize-none`}
          rows={6}
          placeholder={'1. 自己学習（Python3）\n2. メンター会'}
          value={workContent}
          onChange={(e) => setWorkContent(e.target.value)}
          required
        />
      </div>

      <div>
        <label className={labelClass}>所感・反省</label>
        <textarea
          className={`${inputClass} resize-none`}
          rows={4}
          placeholder="キーワードや短文でOK — AIが文章化します"
          value={impressions}
          onChange={(e) => setImpressions(e.target.value)}
          required
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-900/30"
      >
        {loading ? (
          <>
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            生成中...
          </>
        ) : (
          '日報を生成'
        )}
      </button>
    </form>
  )
}
