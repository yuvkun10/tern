export type Bill = { cents: number; people: number };
export function parseBill(message: string, previous?: Bill): Bill | undefined {
  const follow =
    /^(?:what about|how about|make it|try)\s+([1-9][0-9]{0,3})(?:\s+(?:people|ways|friends))?[.?!]?$/i.exec(
      message,
    );
  if (previous && follow)
    return { cents: previous.cents, people: Number(follow[1]) };
  const match =
    /^split\s+(?:(?:a\$|aud\s*\$?|\$)\s*)?((?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:\.[0-9]{1,2})?)\s+(?:(?:between|among|by|for|with|into)\s+)?([1-9][0-9]{0,3})(?:\s+(?:people|ways|friends|parts))?[.?!]?$/i.exec(
      message,
    );
  if (!match?.[1]) return;
  const [whole, fraction = ""] = match[1].replaceAll(",", "").split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (cents > 0 && cents < 1e10) return { cents, people: Number(match[2]) };
}
export type Line = {
  model?: string;
  bill?: Bill | undefined;
  role: "user" | "assistant";
  content: string;
};
export type Thread = {
  id: string;
  title: string;
  pinned: boolean;
  lines: Line[];
  updated: number;
  mode: string;
};
export async function ask(lines: Line[], signal: AbortSignal) {
  const message = lines.at(-1)?.content.trim() || "";
  signal.throwIfAborted?.();
  if (/^repeat$/i.test(message))
    return lines.at(-2)?.content || "Ask a question first.";
  if (/time in melbourne/i.test(message))
    return new Intl.DateTimeFormat("en-AU", {
      timeZone: "Australia/Melbourne",
      dateStyle: "full",
      timeStyle: "long",
    }).format(new Date());
  const bill = parseBill(message, lines.at(-2)?.bill);
  if (bill || /^split\b/i.test(message)) {
    if (!bill) return "Try “Split $84.50 between 3 people”.";
    const { cents, people } = bill;
    const each = Math.floor(cents / people),
      extra = cents % people;
    const money = (n: number) => "A$" + (n / 100).toFixed(2);
    return extra
      ? extra +
          " × " +
          money(each + 1) +
          "\n" +
          (people - extra) +
          " × " +
          money(each) +
          "\n\nThat comes to " +
          money(cents) +
          " exactly."
      : money(each) + " per person.";
  }
  if (/^plan[\n:]/i.test(message))
    return message
      .slice(5)
      .split(/[;\n]/)
      .filter(Boolean)
      .map((s, i) => i + 1 + ". " + s.trim())
      .join("\n");
  return undefined;
}
export const examples: [string,string][] = [
  [
    "Write an email",
    "Write a short, warm thank-you email to the team after a product launch.",
  ],
  ["Split a bill", "Split $84.50 between 3 people"],
  [
    "Make a plan",
    "Plan\nReview the launch notes\nTest VoiceOver\nShare the release build",
  ],
  ["Melbourne time", "What’s the time in Melbourne?"],
];
