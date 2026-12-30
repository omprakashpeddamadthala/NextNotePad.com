import { marked } from "marked";
import DOMPurify from "dompurify";
import { findNoteLinks, findTags } from "@/services/noteLinks/noteLinkText";
import { findTickets, type TicketRule } from "@/services/tickets/ticketLinks";

export const NOTE_HREF = "#note=";
export const TAG_HREF = "#tag=";

marked.setOptions({ gfm: true, breaks: true });

/** Text nodes where a name may become a link: not in code, and not in a link already. */
function linkableText(root: DocumentFragment): Text[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (!node.parentElement?.closest("a, code, pre")) nodes.push(node);
  }
  return nodes;
}

interface LinkMatch {
  start: number;
  end: number;
  href: string;
  label: string;
}

function findLinks(text: string, ticketRules: TicketRule[], noteLinks: boolean): LinkMatch[] {
  const found: LinkMatch[] = [];
  const add = (matches: LinkMatch[]) => {
    // A ticket or tag inside [[a note link]] belongs to that link.
    for (const m of matches) if (!found.some((f) => m.start < f.end && f.start < m.end)) found.push(m);
  };
  if (noteLinks) add(findNoteLinks(text).map((m) => ({ ...m, href: NOTE_HREF + encodeURIComponent(m.target) })));
  add(findTickets(text, ticketRules).map(({ start, end, id, url }) => ({ start, end, label: id, href: url })));
  if (noteLinks) add(findTags(text).map((m) => ({ ...m, href: TAG_HREF + encodeURIComponent(m.target) })));
  return found.sort((a, b) => b.start - a.start);
}

function linkNames(root: DocumentFragment, ticketRules: TicketRule[], noteLinks: boolean): void {
  for (const node of linkableText(root)) {
    // From the end, so earlier positions stay right while the node is split.
    for (const { start, end, href, label } of findLinks(node.data, ticketRules, noteLinks)) {
      const name = node.splitText(start);
      name.splitText(end - start);
      const link = document.createElement("a");
      link.setAttribute("href", href);
      link.textContent = label;
      name.replaceWith(link);
    }
  }
}

function addCopyButtons(root: DocumentFragment): void {
  for (const block of root.querySelectorAll("pre")) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "np-copy-code";
    button.textContent = "Copy";
    // The wrapper keeps the button in place while a long line scrolls.
    const wrapper = document.createElement("div");
    wrapper.className = "np-code-block";
    block.replaceWith(wrapper);
    wrapper.append(block, button);
  }
}

interface RenderOptions {
  ticketRules?: TicketRule[];
  /** For the screen only; a printed note has no use for buttons. */
  copyButtons?: boolean;
  /** Link [[notes]] and #tags. Off where a click can't open them, such as in print. */
  noteLinks?: boolean;
}

export function renderMarkdown(source: string, { ticketRules = [], copyButtons = false, noteLinks = false }: RenderOptions = {}): string {
  const rawHtml = marked.parse(source, { async: false }) as string;
  const root = DOMPurify.sanitize(rawHtml, {
    ADD_ATTR: ["src"],
    ALLOW_DATA_ATTR: false,
    ALLOWED_URI_REGEXP:
      /^(?:(?:https?|mailto|ftp|tel|callto|cid|xmpp|data:image\/(?:png|jpe?g|gif|webp|svg\+xml|bmp|ico|tiff?)):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
    RETURN_DOM_FRAGMENT: true,
  });
  linkNames(root, ticketRules, noteLinks);
  if (copyButtons) addCopyButtons(root);
  const holder = document.createElement("div");
  holder.append(root);
  return holder.innerHTML;
}
