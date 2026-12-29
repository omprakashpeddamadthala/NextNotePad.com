import Link from "next/link";
import { ContentPage } from "@/components/site/ContentPage";
import { DevToolsHubView } from "@/components/devTools/DevToolsHubView";
import { Toaster } from "@/components/ui/sonner";
import { DEV_TOOLS } from "@/services/devTools/registry";
import { pageMetadata, pagesInSection } from "@/lib/seo/site";

const PATH = "/tools";

export const metadata = pageMetadata(PATH);

export default function ToolsPage() {
  return (
    <>
      <ContentPage
        path={PATH}
        heading="Free developer tools in your browser"
        intro={
          <p>
            {DEV_TOOLS.length} small tools for JSON, text, encoding, security, networking, Git and
            CSS. Nothing to install, and no account needed.
          </p>
        }
        related={["/developers", "/keyboard-shortcuts", "/features"]}
        tool={
          // data-standalone hides the buttons that need an open editor.
          <div
            data-standalone
            className="h-[75vh] min-h-96 overflow-hidden rounded-2xl border border-border/70 bg-card text-foreground shadow-raised"
          >
            <DevToolsHubView />
          </div>
        }
      >
        <h2>Tools with their own page</h2>
        <p>These have a guide, examples and an address you can bookmark:</p>
        <ul>
          {pagesInSection("tools")
            .filter((page) => page.path !== PATH)
            .map((page) => (
              <li key={page.path}>
                <Link href={page.path}>{page.navLabel}</Link>: {page.description}
              </li>
            ))}
        </ul>

        <h2>Your text stays with you</h2>
        <p>
          The tools run in your browser. What you paste is not uploaded, and it is
          gone when you reload the page. That makes them suitable for config files
          and API responses you would not paste into an unknown website. For live
          passwords and keys, use test values whenever you can.
        </p>

        <h2>Use them next to your notes</h2>
        <p>
          The same tools sit in a panel beside the editor in the{" "}
          <Link href="/">notepad</Link>. There you can load text from a note, put
          the result back into it, or open it in a new tab. When you paste
          something the notepad recognizes, such as JSON or SQL, it offers the
          matching tool by itself.
        </p>
      </ContentPage>
      <Toaster position="bottom-right" richColors closeButton />
    </>
  );
}
