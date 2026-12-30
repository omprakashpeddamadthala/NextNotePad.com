import { marked } from "marked";
import DOMPurify from "dompurify";
import { findTickets, type TicketRule } from "@/services/tickets/ticketLinks";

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

function linkTickets(root: DocumentFragment, rules: TicketRule[]): void {
  if (rules.length === 0) return;
  for (const node of linkableText(root)) {
    // From the end, so earlier positions stay right while the node is split.
    for (const { start, end, url } of findTickets(node.data, rules).reverse()) {
      const name = node.splitText(start);
      name.splitText(end - start);
      const link = document.createElement("a");
      link.href = url;
      name.replaceWith(link);
      link.append(name);
    }
  }
}

export function renderMarkdown(source: string, ticketRules: TicketRule[] = []): string {
  const rawHtml = marked.parse(source, { async: false }) as string;
  const root = DOMPurify.sanitize(rawHtml, {
    ADD_ATTR: ["src"],
    ALLOW_DATA_ATTR: false,
    ALLOWED_URI_REGEXP:
      /^(?:(?:https?|mailto|ftp|tel|callto|cid|xmpp|data:image\/(?:png|jpe?g|gif|webp|svg\+xml|bmp|ico|tiff?)):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
    RETURN_DOM_FRAGMENT: true,
  });
  linkTickets(root, ticketRules);
  const holder = document.createElement("div");
  holder.append(root);
  return holder.innerHTML;
}
