"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  Search,
  Sparkles,
  Star,
  Wrench,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DEV_TOOLS,
  DEV_TOOL_CATEGORIES,
  getDevToolById,
  type DevToolDef,
} from "@/services/devTools/registry";
import { useDevToolsStore } from "@/store/devToolsStore";
import { runAction } from "@/services/shortcuts/actionRegistry";
import { TiltCard } from "@/components/ui/TiltCard";
import { cn } from "@/lib/utils";
import { TransformToolPanel } from "./TransformToolPanel";
import { CronHelperPanel } from "./CronHelperPanel";
import { CurlConverterPanel } from "./CurlConverterPanel";
import { JwtPanel } from "./JwtPanel";
import { RegexTesterPanel } from "./RegexTesterPanel";
import {
  ChmodPanel,
  KeyPairPanel,
  SubnetCalculatorPanel,
  TimestampPanel,
  TotpPanel,
  UuidNanoIdPanel,
} from "./InteractivePanelsPrimary";
import {
  BrowserUaInspectorPanel,
  ColorContrastPanel,
  CommitBranchPanel,
  CssUnitsClampPanel,
  GitignorePanel,
  JsonPathPanel,
  MockDataPanel,
  NumberBasePanel,
  ReferenceDirectoryPanel,
  SemverGithubPanel,
  UrlInspectorPanel,
  WebSandboxPanel,
} from "./InteractivePanelsSecondary";

function renderPanel(tool: DevToolDef, onCloseModal?: () => void) {
  if (tool.kind === "transform") {
    return <TransformToolPanel key={tool.id} tool={tool} />;
  }
  if (tool.kind === "action" && tool.editorActionId) {
    return (
      <div className="rounded-xl border bg-muted/25 p-6 text-center space-y-3">
        <p className="text-sm font-semibold">{tool.title}</p>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">
          {tool.description}
        </p>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            onCloseModal?.();
            runAction(tool.editorActionId!);
          }}
          className="cursor-pointer in-data-standalone:hidden"
        >
          Open {tool.title}
        </Button>
        <Button asChild size="sm" className="hidden in-data-standalone:inline-flex">
          <Link href="/">Use it in the editor</Link>
        </Button>
      </div>
    );
  }

  switch (tool.id) {
    case "regex-tester":
      return <RegexTesterPanel />;
    case "jwt-decoder":
      return <JwtPanel />;
    case "curl-converter":
      return <CurlConverterPanel />;
    case "subnet-calculator":
      return <SubnetCalculatorPanel />;
    case "cron-helper":
      return <CronHelperPanel />;
    case "timestamp-converter":
      return <TimestampPanel />;
    case "uuid-nanoid-generator":
      return <UuidNanoIdPanel />;
    case "totp-generator":
      return <TotpPanel />;
    case "key-pair-generator":
      return <KeyPairPanel />;
    case "chmod-calculator":
      return <ChmodPanel />;
    case "json-path":
      return <JsonPathPanel />;
    case "mock-data-generator":
      return <MockDataPanel />;
    case "number-base-converter":
      return <NumberBasePanel />;
    case "url-inspector":
      return <UrlInspectorPanel />;
    case "browser-ua-inspector":
      return <BrowserUaInspectorPanel />;
    case "gitignore-builder":
      return <GitignorePanel />;
    case "conventional-commit":
      return <CommitBranchPanel />;
    case "semver-github-parser":
      return <SemverGithubPanel />;
    case "color-contrast-tool":
      return <ColorContrastPanel />;
    case "css-units-clamp":
      return <CssUnitsClampPanel />;
    case "web-sandbox-playground":
      return <WebSandboxPanel />;
    case "http-status-codes":
    case "http-headers-ref":
    case "mime-types-lookup":
    case "git-commands-ref":
    case "ascii-table":
    case "keyboard-inspector":
      return <ReferenceDirectoryPanel toolId={tool.id} />;
    default:
      return null;
  }
}

function ToolCard({
  tool,
  isFav,
  onSelect,
  onToggleFavorite,
}: {
  tool: DevToolDef;
  isFav: boolean;
  onSelect: () => void;
  onToggleFavorite: () => void;
}) {
  return (
    <TiltCard className="group shadow-raised hover:shadow-floating relative flex flex-col justify-between rounded-xl border border-border/70 bg-card p-3.5 hover:border-primary/40">
      <button
        type="button"
        onClick={onSelect}
        className="text-left space-y-1.5 cursor-pointer outline-none"
      >
        <div className="flex items-center justify-between gap-2 pr-6">
          <span className="rounded-md border border-border/70 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
            {tool.badge}
          </span>
        </div>
        <h3 className="text-[13px] font-semibold text-foreground group-hover:text-primary transition-colors leading-snug">
          {tool.title}
        </h3>
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
          {tool.description}
        </p>
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite();
        }}
        aria-label={isFav ? `Remove ${tool.title} from favorites` : `Favorite ${tool.title}`}
        className={cn(
          "absolute top-3 right-3 rounded-md p-1 transition-colors cursor-pointer",
          isFav
            ? "text-amber-500 hover:bg-amber-500/10"
            : "text-muted-foreground/40 hover:text-amber-500 hover:bg-accent",
        )}
      >
        <Star className={cn("size-3.5", isFav && "fill-current")} />
      </button>

      <div className="mt-2.5 hidden items-center justify-end @xl:flex">
        <button
          type="button"
          onClick={onSelect}
          className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground group-hover:text-primary transition-colors cursor-pointer"
        >
          Open <ChevronRight className="size-3" />
        </button>
      </div>
    </TiltCard>
  );
}

export function DevToolsHubView({
  onClose,
  docked = false,
}: {
  onClose?: () => void;
  /** Beside the note instead of covering it, so starting an editor action leaves it open. */
  docked?: boolean;
}) {
  const activeToolId = useDevToolsStore((s) => s.activeToolId);
  const category = useDevToolsStore((s) => s.category);
  const searchQuery = useDevToolsStore((s) => s.searchQuery);
  const favorites = useDevToolsStore((s) => s.favorites);
  const recentToolIds = useDevToolsStore((s) => s.recentToolIds);

  const selectTool = useDevToolsStore((s) => s.selectTool);
  const setCategory = useDevToolsStore((s) => s.setCategory);
  const setSearchQuery = useDevToolsStore((s) => s.setSearchQuery);
  const toggleFavorite = useDevToolsStore((s) => s.toggleFavorite);
  const hydratePrefs = useDevToolsStore((s) => s.hydratePrefs);

  useEffect(() => {
    hydratePrefs();
  }, [hydratePrefs]);

  const activeTool = useMemo(() => getDevToolById(activeToolId), [activeToolId]);

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DEV_TOOLS.filter((tool) => {
      if (category !== "all" && tool.category !== category) return false;
      if (!q) return true;
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.badge.toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.includes(q))
      );
    });
  }, [category, searchQuery]);

  const favoriteTools = useMemo(
    () => favorites.map((id) => getDevToolById(id)).filter((t): t is DevToolDef => Boolean(t)),
    [favorites],
  );

  const recentTools = useMemo(
    () => recentToolIds.map((id) => getDevToolById(id)).filter((t): t is DevToolDef => Boolean(t)),
    [recentToolIds],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: DEV_TOOLS.length };
    for (const tool of DEV_TOOLS) {
      counts[tool.category] = (counts[tool.category] ?? 0) + 1;
    }
    return counts;
  }, []);

  if (activeTool) {
    const isFav = favorites.includes(activeTool.id);
    return (
      <div className="@container flex h-full flex-col overflow-hidden">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-card/60 px-3 @xl:px-6 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => selectTool(null)}
              aria-label="All tools"
              className="h-7 gap-1 text-xs shrink-0 cursor-pointer"
            >
              <ArrowLeft className="size-3.5" />
              <span className="hidden @xl:inline">All Tools</span>
            </Button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm @xl:text-base font-semibold truncate">
                  {activeTool.title}
                </h2>
                <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary shrink-0">
                  {activeTool.badge}
                </span>
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {activeTool.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => toggleFavorite(activeTool.id)}
              aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
              className="h-7 gap-1 text-xs cursor-pointer"
            >
              <Star className={cn("size-3.5", isFav && "fill-amber-500 text-amber-500")} />
              <span className="hidden @xl:inline">{isFav ? "Favorited" : "Favorite"}</span>
            </Button>
            {onClose && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={onClose}
                className="size-7 cursor-pointer"
                aria-label="Close Developer Tools"
              >
                <X className="size-4" />
              </Button>
            )}
          </div>
        </div>

        <div className="np-scrollbar flex-1 overflow-y-auto p-4 @xl:p-6">
          {renderPanel(activeTool, docked ? undefined : onClose)}
        </div>
      </div>
    );
  }

  return (
    <div className="@container flex h-full flex-col overflow-hidden">
      <div className="shrink-0 space-y-3 border-b border-border/70 bg-card/60 px-4 py-3.5 @xl:px-6 @xl:py-4">
        <div className="flex flex-col gap-3 @xl:flex-row @xl:items-center @xl:justify-between">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/12 text-amber-500 ring-1 ring-amber-500/25">
                <Wrench className="size-4.5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold tracking-tight">Developer Tools Hub</h2>
                  <span className="rounded-full border border-border/70 bg-muted px-2 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                    {DEV_TOOLS.length} tools · local
                  </span>
                </div>
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  Formatters, encoders, regex, JWT, cURL, CIDR subnetting, cron, colors &amp; references
                </p>
              </div>
            </div>
            {onClose && (
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={onClose}
                className="size-8 shrink-0 cursor-pointer @xl:hidden"
                aria-label="Close Developer Tools"
              >
                <X className="size-4" />
              </Button>
            )}
          </div>

          <div className="flex w-full items-center gap-2 @xl:w-auto">
            <div className="relative flex-1 @xl:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tools (jwt, json, regex, curl, cron)…"
                className="h-9 bg-background pr-7 pl-8 text-base sm:h-8 sm:text-xs"
                aria-label="Search all developer tools"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
                  aria-label="Clear tool search"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
            {onClose && (
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={onClose}
                className="hidden size-8 shrink-0 cursor-pointer @xl:inline-flex"
                aria-label="Close Developer Tools"
              >
                <X className="size-4" />
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors shrink-0 cursor-pointer",
              category === "all"
                ? "bg-primary text-primary-foreground shadow-key"
                : "bg-muted/60 text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            All ({categoryCounts.all})
          </button>
          {DEV_TOOL_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors shrink-0 cursor-pointer",
                category === c.id
                  ? "bg-primary text-primary-foreground shadow-key"
                  : "bg-muted/60 text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {c.shortLabel} ({categoryCounts[c.id] ?? 0})
            </button>
          ))}
        </div>
      </div>

      <div className="np-scrollbar flex-1 overflow-y-auto p-4 @xl:p-6 space-y-6">
        {!searchQuery && category === "all" && (favoriteTools.length > 0 || recentTools.length > 0) && (
          <div className="grid grid-cols-1 @5xl:grid-cols-2 gap-4">
            {favoriteTools.length > 0 && (
              <div className="rounded-xl border border-border/70 bg-muted/20 shadow-sunken p-3 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Star className="size-3 text-amber-500 fill-amber-500" />
                  Favorites
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {favoriteTools.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => selectTool(t.id)}
                      className="rounded-md border border-border/70 bg-background px-2.5 py-1 text-xs font-medium hover:border-primary/40 hover:text-primary cursor-pointer"
                    >
                      {t.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {recentTools.length > 0 && (
              <div className="rounded-xl border border-border/70 bg-muted/20 shadow-sunken p-3 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Clock className="size-3 text-primary" />
                  Recently Used
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {recentTools.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => selectTool(t.id)}
                      className="rounded-md border border-border/70 bg-background px-2.5 py-1 text-xs font-medium hover:border-primary/40 hover:text-primary cursor-pointer"
                    >
                      {t.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {!searchQuery && category === "all" && (
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-amber-500" />
              Popular Quick Tools
            </h3>
            <div className="grid grid-cols-1 @xl:grid-cols-2 @5xl:grid-cols-4 gap-3">
              {DEV_TOOLS.filter((t) => t.featured).map((tool) => (
                <ToolCard
                  key={tool.id}
                  tool={tool}
                  isFav={favorites.includes(tool.id)}
                  onSelect={() => selectTool(tool.id)}
                  onToggleFavorite={() => toggleFavorite(tool.id)}
                />
              ))}
            </div>
          </section>
        )}

        {filteredTools.length === 0 ? (
          <div className="rounded-xl border border-dashed p-10 text-center space-y-2">
            <p className="text-sm font-medium">No developer tools match &ldquo;{searchQuery}&rdquo;</p>
            <p className="text-xs text-muted-foreground">Try searching for json, jwt, regex, curl, subnet, cron, base64, or color.</p>
          </div>
        ) : category === "all" && !searchQuery ? (
          DEV_TOOL_CATEGORIES.map((cat) => {
            const catTools = filteredTools.filter((t) => t.category === cat.id);
            if (catTools.length === 0) return null;
            return (
              <section key={cat.id} className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {cat.label}
                  </h3>
                  <span className="text-[11px] text-muted-foreground">{cat.description}</span>
                </div>
                <div className="grid grid-cols-1 @xl:grid-cols-2 @5xl:grid-cols-3 @7xl:grid-cols-4 gap-3">
                  {catTools.map((tool) => (
                    <ToolCard
                      key={tool.id}
                      tool={tool}
                      isFav={favorites.includes(tool.id)}
                      onSelect={() => selectTool(tool.id)}
                      onToggleFavorite={() => toggleFavorite(tool.id)}
                    />
                  ))}
                </div>
              </section>
            );
          })
        ) : (
          <div className="grid grid-cols-1 @xl:grid-cols-2 @5xl:grid-cols-3 @7xl:grid-cols-4 gap-3">
            {filteredTools.map((tool) => (
              <ToolCard
                key={tool.id}
                tool={tool}
                isFav={favorites.includes(tool.id)}
                onSelect={() => selectTool(tool.id)}
                onToggleFavorite={() => toggleFavorite(tool.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
