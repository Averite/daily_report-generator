import type { HistoryEntry } from './types'

const STORAGE_KEY = 'nikki_history'
const MAX_ENTRIES = 30

export function loadHistory(): HistoryEntry[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

export function saveEntry(entry: HistoryEntry): void {
  const updated = [entry, ...loadHistory()].slice(0, MAX_ENTRIES)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
}

export function deleteEntry(id: string): void {
  const updated = loadHistory().filter((e) => e.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
}
