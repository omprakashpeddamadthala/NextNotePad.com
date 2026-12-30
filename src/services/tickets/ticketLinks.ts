export interface TicketRule {
  /** Letters before the number, such as "ABC" in ABC-123, or "#" for #123. */
  prefix: string;
  /** Address with {id} for ABC-123 or {number} for 123. */
  url: string;
}

export interface TicketMatch {
  start: number;
  end: number;
  id: string;
  url: string;
}

export const MAX_TICKET_RULES = 20;

/** Why a rule can't be used, or null when it is fine. */
export function ticketRuleProblem(rule: TicketRule): string | null {
  if (!/^(#|[A-Za-z][A-Za-z0-9_]*)$/.test(rule.prefix)) return "Use letters such as ABC, or # on its own";
  if (!/^https?:\/\/[^\s/]+/.test(rule.url)) return "The address must start with https://";
  if (!/\{(id|number)\}/.test(rule.url)) return "The address needs {id} or {number} where the ticket goes";
  return null;
}

/** Ticket names in a text. Ones inside an address or a longer word are left alone. */
export function findTickets(text: string, rules: TicketRule[]): TicketMatch[] {
  const matches: TicketMatch[] = [];
  for (const rule of rules) {
    if (ticketRuleProblem(rule)) continue;
    const name = rule.prefix === "#" ? "#(\\d{1,5})" : `${rule.prefix}-(\\d{1,9})`;
    for (const match of text.matchAll(new RegExp(`(?<![\\w/.=&#?-])${name}(?![\\w-])`, "g"))) {
      matches.push({
        start: match.index,
        end: match.index + match[0].length,
        id: match[0],
        url: rule.url.replaceAll("{id}", match[0]).replaceAll("{number}", match[1]),
      });
    }
  }
  return matches.sort((a, b) => a.start - b.start);
}

/** A short name for a ticket or pull request address, or null when it is any other text. */
export function shortLinkLabel(text: string): string | null {
  const url = text.trim();
  if (!/^https?:\/\/\S+$/.test(url) || !URL.canParse(url)) return null;
  const { hostname, pathname, searchParams } = new URL(url);
  const github = /^\/([\w.-]+\/[\w.-]+)\/(?:pull|issues)\/(\d+)/.exec(pathname);
  if (github && /github/i.test(hostname)) return `${github[1]}#${github[2]}`;
  const gitlab = /^\/(.+?)\/-\/(merge_requests|issues)\/(\d+)/.exec(pathname);
  if (gitlab) return `${gitlab[1]}${gitlab[2] === "issues" ? "#" : "!"}${gitlab[3]}`;
  // Jira and Linear: /browse/ABC-123, /issue/ABC-123/title and boards with selectedIssue=ABC-123.
  const ticket = /\/(?:browse|issue)\/([A-Z][A-Z0-9_]*-\d+)(?=\/|$)/.exec(pathname)?.[1] ?? searchParams.get("selectedIssue");
  return ticket && /^[A-Z][A-Z0-9_]*-\d+$/.test(ticket) ? ticket : null;
}
