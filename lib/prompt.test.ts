import { describe, it, expect } from 'vitest'
import { buildUserPrompt, buildFullPrompt, SYSTEM_PROMPT } from './prompt'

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

describe('buildFullPrompt', () => {
  it('combines system prompt and user prompt', () => {
    const full = buildFullPrompt(input)
    expect(full).toContain('[業務時間]')
    expect(full).toContain('2026/6/4')
  })
})
