'use client'

import type { HistoryEntry } from '@/lib/types'

interface Props {
  history: HistoryEntry[]
  onSelect: (entry: HistoryEntry) => void
  onDelete: (id: string) => void
}

function formatTimestamp(iso: string): string {
  const d = new Date(iso)
  const mo = d.getMonth() + 1
  const da = d.getDate()
  const hh = d.getHours().toString().padStart(2, '0')
  const mm = d.getMinutes().toString().padStart(2, '0')
  return `${mo}/${da} ${hh}:${mm}`
}

export default function HistoryPanel({ history, onSelect, onDelete }: Props) {
  if (history.length === 0) {
    return (
      <p className="text-center text-gray-600 text-sm py-4">履歴はまだありません</p>
    )
  }

  return (
    <ul className="flex flex-col gap-1.5">
      {history.map((entry) => (
        <li
          key={entry.id}
          className="group flex items-center gap-2 rounded-lg bg-gray-800/50 border border-gray-700/60 px-3 py-2 hover:border-indigo-700/60 transition-colors"
        >
          <button
            onClick={() => onSelect(entry)}
            className="flex-1 text-left min-w-0"
          >
            <span className="text-xs text-gray-500 mr-2">{formatTimestamp(entry.createdAt)}</span>
            <span className="text-sm text-gray-300 truncate">{entry.workDate}</span>
          </button>
          <button
            onClick={() => onDelete(entry.id)}
            className="flex-shrink-0 text-xs text-gray-700 group-hover:text-gray-500 hover:!text-red-400 transition-colors"
          >
            削除
          </button>
        </li>
      ))}
    </ul>
  )
}
