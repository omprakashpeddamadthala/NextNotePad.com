"use client";

import { useMemo } from "react";
import { Copy, FilePlus2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { curlToCode } from "@/services/devTools/networkGitTools";
import { copyToClipboard, openOutputAsNewTab } from "./editorBridge";
import { useKeptState } from "./useKeptState";

const SAMPLE_CURL = `curl -X POST https://api.example.com/v1/notes \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer token_123" \\
  -d '{"title":"Hello","public":true}'`;

export function CurlConverterPanel() {
  const [curlInput, setCurlInput] = useKeptState("curl.curlInput", SAMPLE_CURL);
  const [target, setTarget] = useKeptState<"fetch" | "axios" | "python" | "go" | "php" | "httpie">("curl.target", "fetch");

  const code = useMemo(() => curlToCode(curlInput, target), [curlInput, target]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: "fetch", label: "JavaScript fetch()" },
            { id: "axios", label: "Axios" },
            { id: "python", label: "Python requests" },
            { id: "go", label: "Go net/http" },
            { id: "php", label: "PHP cURL" },
            { id: "httpie", label: "HTTPie" },
          ] as const
        ).map((item) => (
          <Button
            key={item.id}
            type="button"
            size="sm"
            variant={target === item.id ? "default" : "outline"}
            onClick={() => setTarget(item.id)}
            className="h-7 text-xs cursor-pointer"
          >
            {item.label}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs">cURL Command</Label>
          <Textarea value={curlInput} onChange={(e) => setCurlInput(e.target.value)} className="min-h-52 font-mono text-xs" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Generated Code</Label>
            <div className="flex gap-1">
              <Button type="button" size="sm" variant="ghost" onClick={() => void copyToClipboard(code, "Code")} className="h-6 gap-1 text-[11px] cursor-pointer">
                <Copy className="size-3" /> Copy
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => void openOutputAsNewTab(`request.${target === "python" ? "py" : target === "go" ? "go" : target === "php" ? "php" : "ts"}`, code)} className="in-data-standalone:hidden h-6 gap-1 text-[11px] cursor-pointer">
                <FilePlus2 className="size-3" /> New Tab
              </Button>
            </div>
          </div>
          <Textarea readOnly value={code} className="min-h-52 font-mono text-xs bg-muted/35" />
        </div>
      </div>
    </div>
  );
}
