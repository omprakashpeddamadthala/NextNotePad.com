import Link from "next/link";
import { ToolPage } from "@/components/site/ToolPage";
import { DiffTool } from "@/components/devTools/toolPagePanels";
import { pageMetadata } from "@/lib/seo/site";

const PATH = "/tools/diff-checker";

export const metadata = pageMetadata(PATH);

export default function DiffCheckerPage() {
  return (
    <ToolPage
      path={PATH}
      heading="Diff checker"
      intro="Paste two texts side by side. Changed lines are marked, down to the exact characters."
      tool={<div className="h-[60vh] min-h-80 overflow-hidden rounded-xl border border-border/70"><DiffTool themeName="notepad-light" /></div>}
      related={["/tools/json-formatter", "/notepad-plus-plus-alternative", "/features"]}
      faq={[
        {
          question: "Is my text uploaded anywhere?",
          answer:
            "No. The tool runs in your browser, so what you paste is not sent to NextNotePad or anyone else. It is gone when you close or reload the page.",
        },
        {
          question: "Can I edit the text while comparing?",
          answer:
            "Yes. Both sides are editable, and the marks update as you type.",
        },
        {
          question: "Can I compare two files?",
          answer:
            "Open both files, copy their text and paste one into each side. In the notepad you can also open two notes and compare them directly.",
        },
        {
          question: "Does it work for Word or PDF files?",
          answer:
            "Only for their text. Copy the text out of the document first. Formatting and images are not compared.",
        },
      ]}
    >
      <h2>How to use it</h2>
      <ol>
        <li>Paste the original on the left.</li>
        <li>Paste the changed version on the right.</li>
        <li>
          Read the marks: lines on the left with a minus were removed or changed,
          and lines on the right with a plus were added or changed.
        </li>
      </ol>
      <p>
        <strong>Swap</strong> exchanges the two sides, which helps when you pasted
        them the wrong way round.
      </p>

      <h2>What people compare</h2>
      <ul>
        <li>Two versions of a config file, to see why one server behaves differently</li>
        <li>A contract or article before and after someone edited it</li>
        <li>An API response from today and one that worked yesterday</li>
        <li>Two SQL queries that should return the same rows</li>
      </ul>

      <h2>Fewer false differences</h2>
      <p>
        Lines that look the same can still differ in spaces or tabs. For JSON, run
        both sides through the <Link href="/tools/json-formatter">JSON formatter</Link>{" "}
        with Sort Keys first, so that only real changes are left.
      </p>
      <p>
        In the notepad itself, the diff checker compares any two open notes, and
        version history compares a note in Google Drive with its older versions.
      </p>
    </ToolPage>
  );
}
