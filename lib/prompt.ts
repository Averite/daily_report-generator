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

export function buildFullPrompt(input: ReportInput): string {
  return `${SYSTEM_PROMPT}\n\n${buildUserPrompt(input)}`
}
