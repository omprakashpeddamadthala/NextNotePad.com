"use client";

import { useEffect, useState } from "react";
import { Braces, ArrowLeft } from "lucide-react";
import { insertIntoActiveOrNewNote } from "@/components/devTools/editorBridge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SkeletonText } from "@/components/ui/skeleton";
import { fillSnippet, matchesSnippet, snippetFields, type Snippet } from "@/services/snippets/snippetText";
import { loadSnippets } from "@/services/snippets/snippets";
import { ENVIRONMENTS, parseValues } from "@/services/runbooks/environments";
import { useSettingsStore } from "@/store/settingsStore";
import { useSnippetsStore } from "@/store/snippetsStore";

export function InsertSnippet({ onDone }: { onDone: () => void }) {
  const [loaded, setLoaded] = useState<{ snippets: Snippet[]; failed: number } | null>(null);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Snippet | null>(() => useSnippetsStore.getState().picked);
  const [values, setValues] = useState<Record<string, string>>({});
  const runbookValues = useSettingsStore((s) => s.settings.runbookValues);

  useEffect(() => {
    let cancelled = false;
    void loadSnippets().then((result) => !cancelled && setLoaded(result));
    return () => {
      cancelled = true;
    };
  }, []);

  function insert(snippet: Snippet) {
    onDone();
    void insertIntoActiveOrNewNote(fillSnippet(snippet.body, values, new Date()), `${snippet.name}.txt`);
  }

  function pick(snippet: Snippet) {
    if (snippetFields(snippet.body).length === 0) insert(snippet);
    else setPicked(snippet);
  }

  if (picked) {
    const saved = ENVIRONMENTS.map((name) => ({ name, values: parseValues(runbookValues[name]) })).filter(({ values }) =>
      snippetFields(picked.body).some((field) => values[field]),
    );
    return (
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          insert(picked);
        }}
      >
        {saved.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            Fill in values for
            {saved.map(({ name, values: savedValues }) => (
              <Button
                key={name}
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-xs capitalize"
                onClick={() => setValues((prev) => ({ ...prev, ...savedValues }))}
              >
                {name}
              </Button>
            ))}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {snippetFields(picked.body).map((field, i) => (
            <div key={field} className="space-y-1">
              <Label htmlFor={`snippet-field-${i}`} className="text-xs">
                {field}
              </Label>
              <Input
                id={`snippet-field-${i}`}
                autoFocus={i === 0}
                value={values[field] ?? ""}
                onChange={(e) => setValues((prev) => ({ ...prev, [field]: e.target.value }))}
                className="font-mono"
              />
            </div>
          ))}
        </div>
        <pre className="max-h-48 overflow-auto rounded-lg border bg-muted/35 p-3 font-mono text-xs whitespace-pre-wrap">
          {fillSnippet(picked.body, values, new Date())}
        </pre>
        <div className="flex justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setPicked(null);
              setValues({});
            }}
          >
            <ArrowLeft className="size-4" /> Back
          </Button>
          <Button type="submit">Insert</Button>
        </div>
      </form>
    );
  }

  if (!loaded) return <SkeletonText lines={5} />;

  const results = loaded.snippets.filter((snippet) => matchesSnippet(snippet, query));

  return (
    <div className="space-y-3">
      {loaded.snippets.length > 0 && (
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || !results[0]) return;
            e.preventDefault();
            pick(results[0]);
          }}
          placeholder="Search snippets…"
          aria-label="Search snippets"
        />
      )}
      {loaded.failed > 0 && (
        <p className="text-xs text-amber-700 dark:text-amber-400">
          {loaded.failed} snippet{loaded.failed === 1 ? "" : "s"} couldn&apos;t be read. Check your connection.
        </p>
      )}
      {results.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          {loaded.snippets.length > 0
            ? "No snippet matches your search."
            : "No snippets yet. Select text in a note, right-click it and choose Save Selection as Snippet."}
        </p>
      ) : (
        <ul className="space-y-1.5">
          {results.map((snippet) => (
            <li key={snippet.id}>
              <button
                type="button"
                onClick={() => pick(snippet)}
                className="flex w-full items-start gap-3 rounded-lg border border-border/70 p-3 text-left transition-colors hover:border-primary/50 hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <Braces className="mt-0.5 size-4 shrink-0 text-primary" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-medium">{snippet.name}</span>
                    {snippet.tags.map((tag) => (
                      <span key={tag} className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                        {tag}
                      </span>
                    ))}
                  </span>
                  <span className="mt-0.5 block truncate font-mono text-xs text-muted-foreground">
                    {snippet.body.trim().split("\n")[0]}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
