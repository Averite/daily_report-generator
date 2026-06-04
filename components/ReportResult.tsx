'use client'

import { useState } from 'react'

interface Props {
  output: string
  loading: boolean
  onRegenerate: () => void
}

export default function ReportResult({ output, loading, onRegenerate }: Props) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    await navigator.clipboard.writeText(output)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex flex-col h-full gap-3">
      <div className="flex items-center justify-between min-h-[28px]">
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">生成結果</span>
        {output && !loading && (
          <div className="flex gap-2">
            <button
              onClick={onRegenerate}
              className="px-3 py-1 text-xs rounded-md border border-gray-700 bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors"
            >
              再生成
            </button>
            <button
              onClick={handleCopy}
              className="px-3 py-1 text-xs rounded-md bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
            >
              {copied ? '✓ コピー済み' : 'コピー'}
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 rounded-xl bg-gray-900 border border-gray-800 p-5 min-h-[400px] relative">
        {loading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-gray-600">
            <svg className="animate-spin h-7 w-7 text-indigo-500" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            <span className="text-sm text-gray-500">日報を生成中...</span>
          </div>
        ) : output ? (
          <pre className="whitespace-pre-wrap text-gray-200 text-sm font-mono leading-relaxed">{output}</pre>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-gray-700 text-sm">
            左のフォームに入力して「日報を生成」をクリック
          </div>
        )}
      </div>
    </div>
  )
}
