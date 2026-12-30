import { HomeContent } from "@/components/site/HomeContent";
import { SiteFooter } from "@/components/site/SiteFooter";
import { HomeEditor } from "./HomeEditor";
import { SignedOutOnly } from "./SignedOutOnly";

/**
 * The editor fills the first screen. The root <body> is overflow-hidden, so
 * this div scrolls to reveal the server-rendered description below it.
 * In the installed app and for signed-in users only the editor shows.
 */
export default function Home() {
  return (
    <div className="h-full overflow-y-auto overscroll-none [@media(display-mode:standalone)]:overflow-hidden [@media(display-mode:window-controls-overlay)]:overflow-hidden">
      <div className="flex h-full flex-col">
        <HomeEditor />
      </div>
      <SignedOutOnly>
        <div className="[@media(display-mode:standalone)]:hidden [@media(display-mode:window-controls-overlay)]:hidden">
          <HomeContent />
          <SiteFooter />
        </div>
      </SignedOutOnly>
    </div>
  );
}
