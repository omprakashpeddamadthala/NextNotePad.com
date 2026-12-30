import { defaultFilter } from "cmdk";

export interface Ranked<T> {
  item: T;
  score: number;
}

/** A match in the name beats the same match in the extra search words. */
const SEARCH_WORD_WEIGHT = 0.9;

/** Matching items, best first. Letters may be skipped, so "rdme" finds README. */
export function rank<T>(items: T[], query: string, textOf: (item: T) => [text: string, words?: string[]]): Ranked<T>[] {
  return items
    .map((item) => {
      const [text, words] = textOf(item);
      // In one case, because cmdk ranks "json" above "JSON" otherwise.
      const byName = defaultFilter!(text.toLowerCase(), query.toLowerCase());
      const byWords = words ? defaultFilter!(text.toLowerCase(), query.toLowerCase(), words) : 0;
      return { item, score: Math.max(byName, byWords * SEARCH_WORD_WEIGHT) };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);
}

/** A match this much weaker than the best one only shares a few scattered letters. */
const WEAK_MATCH = 0.15;

export interface ResultGroup<T> {
  heading: string;
  results: Ranked<T>[];
  max: number;
}

/** Drops weak matches, shortens long groups and puts the group with the best match first. */
export function orderGroups<T>(groups: ResultGroup<T>[]): { heading: string; items: T[] }[] {
  const top = (group: ResultGroup<T>) => group.results[0]?.score ?? 0;
  const best = Math.max(0, ...groups.map(top));
  return groups
    .filter((group) => top(group) > 0 && top(group) >= best * WEAK_MATCH)
    .sort((a, b) => top(b) - top(a))
    .map(({ heading, results, max }) => ({
      heading,
      items: results.filter(({ score }) => score >= best * WEAK_MATCH).slice(0, max).map(({ item }) => item),
    }));
}
