"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveSnippet } from "@/services/snippets/snippets";
import { useSnippetsStore } from "@/store/snippetsStore";

export function SaveSnippet({ onDone }: { onDone: () => void }) {
  const { text, extension } = useSnippetsStore((s) => s.selection);
  const [name, setName] = useState("");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const saved = await saveSnippet({ name, tags, body: text, extension });
    setSaving(false);
    if (saved) onDone();
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="snippet-name" className="text-xs">
            Name
          </Label>
          <Input
            id="snippet-name"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Deploy command"
            maxLength={80}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="snippet-tags" className="text-xs">
            Tags (optional)
          </Label>
          <Input
            id="snippet-tags"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="deploy, ssh"
            maxLength={120}
          />
        </div>
      </div>
      <pre className="max-h-48 overflow-auto rounded-lg border bg-muted/35 p-3 font-mono text-xs whitespace-pre-wrap">
        {text}
      </pre>
      <div className="flex justify-end">
        <Button type="submit" disabled={!name.trim() || saving}>
          {saving ? "Saving…" : "Save snippet"}
        </Button>
      </div>
    </form>
  );
}
