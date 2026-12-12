export type Line = { role: 'user' | 'assistant'; content: string }
export type Thread = {
  id: string
  title: string
  pinned: boolean
  lines: Line[]
  updated: number
  mode: string
}
export async function ask(lines: Line[], signal: AbortSignal) {
  const message = lines.at(-1)?.content.trim() || ''
  signal.throwIfAborted?.()
  if (/^repeat$/i.test(message)) return lines.at(-2)?.content || 'Ask a question first.'
  if (/time in melbourne/i.test(message))
    return new Intl.DateTimeFormat('en-AU', {
      timeZone: 'Australia/Melbourne',
      dateStyle: 'full',
      timeStyle: 'long',
    }).format(new Date())
  if (/^split /i.test(message)) {
    const [amount, people] = message.match(/[0-9.]+/g)?.map(Number) || []
    if (!(amount > 0 && amount < 1e8 && Number.isInteger(people) && people >= 1 && people < 10000))
      return 'Try “Split $84.50 between 3 people”.'
    const cents = Math.round(amount * 100),
      each = Math.floor(cents / people),
      extra = cents % people
    const money = (n: number) => 'A$' + (n / 100).toFixed(2)
    return extra
      ? extra +
          ' × ' +
          money(each + 1) +
          '\n' +
          (people - extra) +
          ' × ' +
          money(each) +
          '\n\nThat comes to ' +
          money(cents) +
          ' exactly.'
      : money(each) + ' per person.'
  }
  if (/^plan[\n:]/i.test(message))
    return message
      .slice(5)
      .split(/[;\n]/)
      .filter(Boolean)
      .map((s, i) => i + 1 + '. ' + s.trim())
      .join('\n')
  return 'The browser has three local tools. Try “Time in Melbourne”, “Split $90 between 3 people” or begin a list with “Plan:” and separate tasks with semicolons. General chat requires Apple Intelligence in the iOS app.'
}
export const examples = [
  ['Split a bill', 'Split $84.50 between 3 people'],
  ['Make a plan', 'Plan\nReview the launch notes\nTest VoiceOver\nShare the release build'],
  ['Melbourne time', 'What’s the time in Melbourne?'],
]
