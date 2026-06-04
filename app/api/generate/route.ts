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
