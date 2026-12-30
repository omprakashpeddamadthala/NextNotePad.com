import { isInternalGoalsNode, type NodeMap } from "@/lib/utils/treeUtils";
import type { FileNode } from "@/types/file";

export interface TextMatch {
  start: number;
  end: number;
  /** The note or tag it points to. */
  target: string;
  label: string;
}

/** [[note]] and [[note|other words]]. */
export function findNoteLinks(text: string): TextMatch[] {
  return [...text.matchAll(/\[\[([^[\]|\s][^[\]|\n]*)(?:\|([^[\]\n]+))?\]\]/g)].map((match) => {
    const target = match[1].trim();
    return { start: match.index, end: match.index + match[0].length, target, label: match[2]?.trim() || target };
  });
}

/** #tags. Colors such as #fff, numbers and parts of an address are not tags. */
export function findTags(text: string): TextMatch[] {
  return [...text.matchAll(/(?<![\w&/#.=?-])#([A-Za-z][\w/-]*)/g)]
    .filter((match) => !/^([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(match[1]))
    .map((match) => ({ start: match.index, end: match.index + match[0].length, target: match[1], label: match[0] }));
}

const withoutExtension = (name: string) => name.replace(/\.[^./]+$/, "");

/** The note a link means: by path or name, with or without extension. A note in the same folder wins. */
export function resolveNoteLink(nodes: NodeMap, target: string, fromId: string | null): FileNode | undefined {
  const wanted = target.toLowerCase().replace(/^\//, "");
  const matches = Object.values(nodes).filter((node): node is FileNode => {
    if (node.type !== "file" || node.deleted || isInternalGoalsNode(nodes, node)) return false;
    return [node.name, node.path.replace(/^\//, "")].some((text) => {
      const name = text.toLowerCase();
      return name === wanted || withoutExtension(name) === wanted;
    });
  });
  const folder = fromId ? nodes[fromId]?.parentId : null;
  return matches.find((node) => node.parentId === folder) ?? matches[0];
}
