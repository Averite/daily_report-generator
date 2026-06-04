# 日報ジェネレーター Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a dark-themed Next.js web app that generates structured Japanese daily business reports by calling the local `claude` CLI, with localStorage history.

**Architecture:** Next.js 14 App Router with TypeScript; AI calls are server-side only via an API route that spawns `claude --print` as a child process (uses existing Claude Code subscription, no API key needed); history persisted in localStorage (max 30 entries); two-column split layout (form left, output right) with responsive mobile stacking; plain-text result display. **Local-only** — not deployable to Vercel.

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS v3, Node.js `child_process`, Vitest + happy-dom

---

## File Map

| File | Responsibility |
|---|---|
| `lib/types.ts` | `ReportInput` and `HistoryEntry` interfaces |
| `lib/storage.ts` | localStorage CRUD: `saveEntry`, `loadHistory`, `deleteEntry` |
| `lib/prompt.ts` | `SYSTEM_PROMPT` constant + `buildUserPrompt(input)` |
| `app/api/generate/route.ts` | POST handler — validates input, spawns `claude --print`, returns `{ output }` |
| `components/ReportForm.tsx` | All 5 input fields, submit button with spinner |
| `components/ReportResult.tsx` | Pre-formatted output, Copy + Regenerate buttons |
| `components/HistoryPanel.tsx` | Scrollable list of past reports, click-to-load, delete |
| `app/layout.tsx` | Root layout, dark bg, Geist Mono font |
| `app/globals.css` | Tailwind base, dark scrollbar, date/time picker invert |
| `app/page.tsx` | Wires form → API → result → history; history drawer toggle |
| `lib/claude.ts` | `runClaude(prompt)` — spawns `claude --print` subprocess, returns stdout |

---

### Task 1: Project Initialization

**Files:**
- Create: all root config files (via create-next-app)
- Create: `vitest.config.ts`

- [ ] **Step 1: Scaffold Next.js project**

Run inside `/Users/averite/Desktop/日报生成器`:
```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --no-src-dir --import-alias="@/*" --yes
```
Expected: `package.json`, `tsconfig.json`, `tailwind.config.ts`, `app/` directory created.

- [ ] **Step 2: Install dev dependencies**

```bash
npm install -D vitest @vitest/coverage-v8 happy-dom
```

- [ ] **Step 3: Create `vitest.config.ts`**

```typescript
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'happy-dom',
  },
})
```

- [ ] **Step 5: Add test scripts to `package.json`**

In the `"scripts"` object, add:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 6: Verify scaffolding works**

```bash
npm run dev
```
Expected: Next.js dev server starts on http://localhost:3000 with no errors. Then `Ctrl+C` to stop.

- [ ] **Step 7: Commit**

```bash
git add .
git commit -m "feat: initialize Next.js project with Anthropic SDK and Vitest"
```

---

### Task 2: TypeScript Types

**Files:**
- Create: `lib/types.ts`

- [ ] **Step 1: Create `lib/types.ts`**

```typescript
export interface ReportInput {
  workDate: string    // display format e.g. "2026/6/4"
  startTime: string   // "HH:MM" e.g. "09:35"
  endTime: string     // "HH:MM" e.g. "18:40"
  workContent: string // raw multi-line text, numbered list
  impressions: string // keywords or short sentences
}

export interface HistoryEntry {
  id: string        // String(Date.now())
  createdAt: string // ISO 8601 timestamp
  workDate: string  // same as ReportInput.workDate
  output: string    // full generated report text
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/types.ts
git commit -m "feat: add shared TypeScript types"
```

---

### Task 3: Storage Utilities (TDD)

**Files:**
- Create: `lib/storage.ts`
- Create: `lib/storage.test.ts`

- [ ] **Step 1: Write failing tests — create `lib/storage.test.ts`**

```typescript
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
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test
```
Expected: FAIL — "Cannot find module './storage'"

- [ ] **Step 3: Implement `lib/storage.ts`**

```typescript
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
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
npm test
```
Expected: PASS — 6 tests passing

- [ ] **Step 5: Commit**

```bash
git add lib/storage.ts lib/storage.test.ts
git commit -m "feat: add localStorage history utilities with tests"
```

---

### Task 4: Prompt Builder (TDD)

**Files:**
- Create: `lib/prompt.ts`
- Create: `lib/prompt.test.ts`

- [ ] **Step 1: Write failing tests — create `lib/prompt.test.ts`**

```typescript
import { describe, it, expect } from 'vitest'
import { buildUserPrompt, SYSTEM_PROMPT } from './prompt'

const input = {
  workDate: '2026/6/4',
  startTime: '09:35',
  endTime: '18:40',
  workContent: '1. 自己学習（Python3）\n2. メンター会',
  impressions: 'decimalモジュール、乱数、統計、dateutil',
}

describe('buildUserPrompt', () => {
  it('includes the work date', () => {
    expect(buildUserPrompt(input)).toContain('2026/6/4')
  })

  it('includes start and end times', () => {
    const prompt = buildUserPrompt(input)
    expect(prompt).toContain('09:35')
    expect(prompt).toContain('18:40')
  })

  it('includes the work content', () => {
    expect(buildUserPrompt(input)).toContain('自己学習（Python3）')
  })

  it('includes the impressions keywords', () => {
    expect(buildUserPrompt(input)).toContain('decimalモジュール')
  })
})

describe('SYSTEM_PROMPT', () => {
  it('contains all required section headers', () => {
    expect(SYSTEM_PROMPT).toContain('[業務時間]')
    expect(SYSTEM_PROMPT).toContain('[業務場所]')
    expect(SYSTEM_PROMPT).toContain('[業務内容]')
    expect(SYSTEM_PROMPT).toContain('[所感・反省]')
    expect(SYSTEM_PROMPT).toContain('[未取得資格試験予定日]')
  })

  it('contains the hardcoded business location', () => {
    expect(SYSTEM_PROMPT).toContain('新国際ビル')
  })

  it('contains the hardcoded cert list', () => {
    expect(SYSTEM_PROMPT).toContain('Python3エンジニア認定実践試験')
    expect(SYSTEM_PROMPT).toContain('Java Silver')
    expect(SYSTEM_PROMPT).toContain('AWS SAA')
  })
})
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test
```
Expected: FAIL — "Cannot find module './prompt'"

- [ ] **Step 3: Implement `lib/prompt.ts`**

```typescript
import type { ReportInput } from './types'

export const SYSTEM_PROMPT = `あなたは日報作成アシスタントです。
ユーザーが提供する業務情報をもとに、以下のフォーマットに従い日報を生成してください。
フォーマット外の挨拶・前置き・説明文は一切出力しないこと。必ずフォーマット通りに出力すること。

出力フォーマット：

[業務時間]
{業務日}  {開始時刻} - {終了時刻}

[業務場所]
新国際ビル

[業務内容]
{業務内容を番号付きリストで整形。入力が既に番号付きの場合はそのまま使用。}

[所感・反省]
{提供されたキーワードや文章をもとに3〜5文の自然な日本語（です・ます調）で生成。具体的な内容に言及すること。}

[未取得資格試験予定日]
・~~G検定~~（合格）
・~~基本情報技術者試験~~（合格）
・Python3エンジニア認定実践試験（6月21日）
・Java Silver（7月までに受験予定）
・AWS SAA（未定）`

export function buildUserPrompt(input: ReportInput): string {
  return `以下の情報をもとに日報を作成してください。

業務日：${input.workDate}
開始時刻：${input.startTime}
終了時刻：${input.endTime}

業務内容：
${input.workContent}

所感・反省のメモ・キーワード：
${input.impressions}`
}
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
npm test
```
Expected: PASS — 7 tests passing (6 from storage + 7 from prompt = 13 total if both run together, or 7 from prompt alone)

- [ ] **Step 5: Commit**

```bash
git add lib/prompt.ts lib/prompt.test.ts
git commit -m "feat: add prompt builder with system prompt and user prompt template"
```

---

### Task 5: Claude CLI Wrapper + API Route

**Files:**
- Create: `lib/claude.ts`
- Create: `app/api/generate/route.ts`

- [ ] **Step 1: Create `lib/claude.ts`**

```typescript
import { spawn } from 'child_process'

export function runClaude(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn('claude', ['--print', '--output-format', 'text'], {
      stdio: ['pipe', 'pipe', 'pipe'],
    })

    let stdout = ''
    let stderr = ''

    proc.stdout.on('data', (d: Buffer) => { stdout += d.toString() })
    proc.stderr.on('data', (d: Buffer) => { stderr += d.toString() })

    proc.on('error', (err) => reject(new Error(`claude CLI not found: ${err.message}`)))

    proc.on('close', (code) => {
      if (code === 0) {
        resolve(stdout.trim())
      } else {
        reject(new Error(stderr.trim() || `claude exited with code ${code}`))
      }
    })

    proc.stdin.write(prompt)
    proc.stdin.end()
  })
}
```

- [ ] **Step 2: Create `app/api/generate/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { buildFullPrompt } from '@/lib/prompt'
import { runClaude } from '@/lib/claude'
import type { ReportInput } from '@/lib/types'

export const maxDuration = 60

export async function POST(req: NextRequest) {
  const body = (await req.json()) as ReportInput

  if (!body.workDate || !body.startTime || !body.endTime || !body.workContent) {
    return NextResponse.json({ error: '必須項目が不足しています' }, { status: 400 })
  }

  const output = await runClaude(buildFullPrompt(body))
  return NextResponse.json({ output })
}
```

- [ ] **Step 3: Update `lib/prompt.ts` — add `buildFullPrompt`**

In `lib/prompt.ts`, add this function after `buildUserPrompt`:

```typescript
export function buildFullPrompt(input: ReportInput): string {
  return `${SYSTEM_PROMPT}\n\n${buildUserPrompt(input)}`
}
```

Also update `lib/prompt.test.ts` to import and test `buildFullPrompt`:

```typescript
import { buildUserPrompt, buildFullPrompt, SYSTEM_PROMPT } from './prompt'

// add after existing describe blocks:
describe('buildFullPrompt', () => {
  it('combines system prompt and user prompt', () => {
    const full = buildFullPrompt(input)
    expect(full).toContain('[業務時間]')
    expect(full).toContain('2026/6/4')
  })
})
```

- [ ] **Step 4: Run all tests**

```bash
npm test
```
Expected: all tests pass (now includes buildFullPrompt test)

- [ ] **Step 5: Start dev server and smoke-test the route**

```bash
npm run dev
```

In a second terminal:
```bash
curl -s -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "workDate": "2026/6/4",
    "startTime": "09:35",
    "endTime": "18:40",
    "workContent": "1. 自己学習（Python3）\n2. メンター会",
    "impressions": "decimalモジュール、乱数、統計、dateutilを学習"
  }'
```
Expected: JSON `{ "output": "[業務時間]\n2026/6/4  09:35 - 18:40\n\n[業務場所]\n新国際ビル\n..." }` — verify all 5 section headers are present.

- [ ] **Step 6: Commit**

```bash
git add lib/claude.ts lib/prompt.ts lib/prompt.test.ts app/api/generate/route.ts
git commit -m "feat: add claude CLI wrapper and generate API route"
```

---

### Task 6: ReportForm Component

**Files:**
- Create: `components/ReportForm.tsx`

- [ ] **Step 1: Create `components/ReportForm.tsx`**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add components/ReportForm.tsx
git commit -m "feat: add ReportForm component with dark styling"
```

---

### Task 7: ReportResult Component

**Files:**
- Create: `components/ReportResult.tsx`

- [ ] **Step 1: Create `components/ReportResult.tsx`**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add components/ReportResult.tsx
git commit -m "feat: add ReportResult component with copy and regenerate"
```

---

### Task 8: HistoryPanel Component

**Files:**
- Create: `components/HistoryPanel.tsx`

- [ ] **Step 1: Create `components/HistoryPanel.tsx`**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add components/HistoryPanel.tsx
git commit -m "feat: add HistoryPanel component"
```

---

### Task 9: Main Page and Layout

**Files:**
- Modify: `app/layout.tsx`
- Modify: `app/globals.css`
- Modify: `app/page.tsx`

- [ ] **Step 1: Replace `app/layout.tsx`**

```typescript
import type { Metadata } from 'next'
import { Geist_Mono } from 'next/font/google'
import './globals.css'

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
})

export const metadata: Metadata = {
  title: '日報ジェネレーター',
  description: 'AI日報自動生成ツール',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className={`${geistMono.variable} font-mono bg-gray-950 text-gray-100 antialiased min-h-screen`}>
        {children}
      </body>
    </html>
  )
}
```

- [ ] **Step 2: Replace `app/globals.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  color-scheme: dark;
}

input[type='date']::-webkit-calendar-picker-indicator,
input[type='time']::-webkit-calendar-picker-indicator {
  filter: invert(0.7) brightness(1.2);
  cursor: pointer;
}

::-webkit-scrollbar {
  width: 5px;
  height: 5px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: #374151;
  border-radius: 4px;
}
::-webkit-scrollbar-thumb:hover {
  background: #4b5563;
}
```

- [ ] **Step 3: Replace `app/page.tsx`**

```typescript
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
```

- [ ] **Step 4: Run the app and do a full visual check**

```bash
npm run dev
```
Open http://localhost:3000. Verify:
- [ ] Dark gray background with no white flash
- [ ] Header is sticky at the top
- [ ] Left panel: all 5 fields visible, date defaults to today
- [ ] Right panel: placeholder text "左のフォームに入力して..." visible
- [ ] 履歴 button visible in header
- [ ] No console errors

- [ ] **Step 5: Commit**

```bash
git add app/layout.tsx app/globals.css app/page.tsx
git commit -m "feat: assemble main page with dark split layout and history drawer"
```

---

### Task 10: End-to-End Verification

- [ ] **Step 1: Full E2E test**

With `npm run dev` running at http://localhost:3000:
1. Fill workDate (should default to today's date)
2. Set startTime: `09:35`, endTime: `18:40`
3. Enter workContent:
   ```
   1. 自己学習（Python3）
   2. メンター会
   ```
4. Enter impressions: `decimalモジュール、乱数、統計、dateutilを学習`
5. Click 「日報を生成」
6. Verify: button becomes disabled + "生成中..." with spinner
7. Verify: result appears with correct 5-section format including `[未取得資格試験予定日]` section
8. Verify: clicking 「コピー」 changes text to "✓ コピー済み" for 2 seconds and copies to clipboard
9. Verify: clicking 「再生成」 triggers another generation
10. Verify: 履歴 button in header shows count badge `1`
11. Verify: clicking 履歴 shows the history drawer with one entry
12. Verify: clicking the entry loads its output and closes the drawer
13. Verify: clicking 削除 removes the entry

- [ ] **Step 2: Type check**

```bash
npx tsc --noEmit
```
Expected: no errors

- [ ] **Step 3: Run all unit tests**

```bash
npm test
```
Expected: all tests pass (13+ tests across storage and prompt modules)

- [ ] **Step 4: Lint**

```bash
npm run lint
```
Expected: no errors

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "feat: complete nikki generator with dark UI, AI generation, and localStorage history"
```

---

## Running Locally

```bash
npm run dev
# Open http://localhost:3000
# Requires: claude CLI installed and authenticated (claude --version to verify)
```

---

## Summary

10 tasks, ~40 steps, ~14 unit tests covering core utilities. The critical path is: types → storage → prompt → claude wrapper + API route → components → page assembly → E2E verification. No API key needed — uses local `claude` CLI authentication.
