"use client";

import {
  AppWindow,
  BookOpen,
  CircleHelp,
  Code2,
  Coffee,
  Download,
  Ellipsis,
  FileCode2,
  Heart,
  Info,
  Lock,
  Send,
  Settings2,
  ShieldCheck,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useInstallApp } from "@/components/pwa/InstallAppButton";
import { useActiveFile } from "@/hooks/useActiveFile";
import { LANGUAGES } from "@/lib/constants/languages";
import { SUPPORT_LINKS } from "@/lib/constants/branding";
import { setFileLanguage } from "@/services/fileOperations";
import { useDialogStore } from "@/store/dialogStore";
import { useLockStore } from "@/store/lockStore";
import { useTabsStore } from "@/store/tabsStore";
import { useTabNodes } from "@/store/diskFilesStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { EncodingName } from "@/types/settings";

const ENCODINGS: EncodingName[] = [
  "UTF-8",
  "UTF-8 BOM",
  "UTF-16 LE",
  "UTF-16 BE",
  "ASCII",
  "ISO-8859-1",
];

const HELP_LINKS = [
  { href: "/features", label: "Features & Guides", Icon: BookOpen },
  { href: "/security", label: "Privacy & Security", Icon: ShieldCheck },
  { href: "/faq", label: "FAQ", Icon: CircleHelp },
];

export function MoreMenu() {
  const { file } = useActiveFile();
  const updateNode = useWorkspaceStore((s) => s.updateNode);
  const tabs = useTabsStore((s) => s.tabs);
  const activeTabId = useTabsStore((s) => s.activeTabId);
  const setActiveTab = useTabsStore((s) => s.setActiveTab);
  const nodes = useTabNodes();
  const openDialog = useDialogStore((s) => s.openDialog);
  // Here and not in the item, because the browser offers the install prompt before the menu is opened.
  const { installed, install } = useInstallApp();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="More menus (Settings, Language, Encoding, Window, Help)"
        title="More (Settings, Language, Encoding, Window, Help)"
        className="text-foreground hover:bg-accent/80 hover:text-foreground focus-visible:ring-ring/30 data-[state=open]:bg-accent data-[state=open]:text-foreground flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-md px-1.5 text-xs font-medium transition-[color,background-color] duration-100 ease-out outline-none focus-visible:ring-1"
      >
        <Ellipsis className="size-3.5" />
        <span className="hidden 2xl:inline">More</span>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        sideOffset={6}
        className="w-60"
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Code2 /> Language
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-52">
            {!file ? (
              <DropdownMenuLabel className="text-muted-foreground font-normal">
                Open a file to set language
              </DropdownMenuLabel>
            ) : (
              <DropdownMenuRadioGroup
                value={file.language}
                onValueChange={(v) => setFileLanguage(file.id, v)}
              >
                <div className="np-scrollbar max-h-72 overflow-y-auto">
                  {LANGUAGES.map((lang) => (
                    <DropdownMenuRadioItem key={lang.id} value={lang.id}>
                      {lang.label}
                    </DropdownMenuRadioItem>
                  ))}
                </div>
              </DropdownMenuRadioGroup>
            )}
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <FileCode2 /> Encoding
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-48">
            {!file ? (
              <DropdownMenuLabel className="text-muted-foreground font-normal">
                Open a file to set encoding
              </DropdownMenuLabel>
            ) : (
              <DropdownMenuRadioGroup
                value={file.encoding}
                onValueChange={(v) => updateNode(file.id, { encoding: v })}
              >
                {ENCODINGS.map((enc) => (
                  <DropdownMenuRadioItem key={enc} value={enc}>
                    {enc}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            )}
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <AppWindow /> Window ({tabs.length})
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-56">
            <DropdownMenuItem
              onSelect={() => {
                const lockStore = useLockStore.getState();
                if (lockStore.enabled) {
                  void lockStore.lock();
                } else {
                  openDialog("settings");
                }
              }}
            >
              <Lock /> Lock Application
              <DropdownMenuShortcut>Ctrl+Alt+L</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {tabs.length === 0 ? (
              <DropdownMenuLabel className="text-muted-foreground font-normal">
                No open tabs
              </DropdownMenuLabel>
            ) : (
              tabs.map((tab) => {
                const node = nodes[tab.fileId];
                return (
                  <DropdownMenuItem
                    key={tab.id}
                    onSelect={() => setActiveTab(tab.id)}
                    className={tab.id === activeTabId ? "bg-accent" : ""}
                  >
                    <AppWindow /> {node?.name ?? "Untitled"}
                  </DropdownMenuItem>
                );
              })
            )}
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSeparator />

        <DropdownMenuItem onSelect={() => openDialog("settings")}>
          <Settings2 /> Settings
          <DropdownMenuShortcut>Ctrl+,</DropdownMenuShortcut>
        </DropdownMenuItem>
        {!installed && (
          <DropdownMenuItem onSelect={() => void install()}>
            <Download /> Install App
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => openDialog("about")}>
          <Info /> About NextNotePad.com
        </DropdownMenuItem>

        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <CircleHelp /> Help &amp; Support
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-56">
            <DropdownMenuItem onSelect={() => openDialog("support")}>
              <Heart /> Support Developer
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a
                href={SUPPORT_LINKS.buyMeACoffeeUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Coffee /> Buy Me a Coffee
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a
                href={SUPPORT_LINKS.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Send /> Telegram ({SUPPORT_LINKS.telegramHandle})
              </a>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {HELP_LINKS.map(({ href, label, Icon }) => (
              <DropdownMenuItem key={href} asChild>
                <a href={href} target="_blank" rel="noopener">
                  <Icon /> {label}
                </a>
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
