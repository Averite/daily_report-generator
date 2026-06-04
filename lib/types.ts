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
