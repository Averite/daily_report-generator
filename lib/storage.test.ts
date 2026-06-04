import { describe, it, expect, beforeEach } from 'vitest'
import { saveEntry, loadHistory, deleteEntry } from './storage'
import type { HistoryEntry } from './types'

const mockEntry: HistoryEntry = {
  id: '1717488000000',
  createdAt: '2026-06-04T09:00:00.000Z',
  workDate: '2026/6/4',
  output: '[業務時間]\n2026/6/4  09:00 - 18:00\n',
}

beforeEach(() => {
  localStorage.clear()
})

describe('saveEntry', () => {
  it('saves an entry and loadHistory returns it', () => {
    saveEntry(mockEntry)
    expect(loadHistory()).toHaveLength(1)
    expect(loadHistory()[0].id).toBe('1717488000000')
  })

  it('prepends new entries so latest is first', () => {
    saveEntry({ ...mockEntry, id: 'old' })
    saveEntry({ ...mockEntry, id: 'new' })
    expect(loadHistory()[0].id).toBe('new')
  })

  it('caps history at 30 entries', () => {
    for (let i = 0; i < 35; i++) {
      saveEntry({ ...mockEntry, id: String(i) })
    }
    expect(loadHistory()).toHaveLength(30)
  })
})

describe('deleteEntry', () => {
  it('removes the entry with the given id', () => {
    saveEntry(mockEntry)
    deleteEntry('1717488000000')
    expect(loadHistory()).toHaveLength(0)
  })

  it('leaves other entries intact', () => {
    saveEntry({ ...mockEntry, id: 'a' })
    saveEntry({ ...mockEntry, id: 'b' })
    deleteEntry('a')
    expect(loadHistory()).toHaveLength(1)
    expect(loadHistory()[0].id).toBe('b')
  })
})

describe('loadHistory', () => {
  it('returns empty array when localStorage is empty', () => {
    expect(loadHistory()).toEqual([])
  })
})
