import Link from "next/link";
import { ToolPage } from "@/components/site/ToolPage";
import { JsonFormatterTool } from "@/components/devTools/toolPagePanels";
import { pageMetadata } from "@/lib/seo/site";

const PATH = "/tools/json-formatter";

export const metadata = pageMetadata(PATH);

export default function JsonFormatterPage() {
  return (
    <ToolPage
      path={PATH}
      heading="JSON formatter and validator"
      intro="Paste JSON to format it as you type. If something is wrong, you see the exact line and column."
      tool={<JsonFormatterTool />}
      related={["/tools/jwt-decoder", "/tools/diff-checker", "/developers"]}
      faq={[
        {
          question: "Is my JSON uploaded anywhere?",
          answer:
            "No. The tool runs in your browser, so what you paste is not sent to NextNotePad or anyone else. It is gone when you close or reload the page.",
        },
        {
          question: "Why does it reject comments and trailing commas?",
          answer:
            "Standard JSON allows neither, and most APIs refuse them. The formatter follows the same rules, so JSON that passes here is accepted by strict parsers too.",
        },
        {
          question: "Does sorting keys change my data?",
          answer:
            "The values stay the same. Only the order of the keys inside each object changes. Lists keep their order, because order matters there.",
        },
        {
          question: "How large can the JSON be?",
          answer:
            "There is no fixed limit. It depends on your device, and several megabytes usually work well.",
        },
      ]}
    >
      <h2>What each button does</h2>
      <ul>
        <li>
          <strong>Format</strong> adds line breaks and indentation, with 2 or 4
          spaces.
        </li>
        <li>
          <strong>Minify</strong> removes every space that is not needed, which
          makes the text smaller for a request or a config value.
        </li>
        <li>
          <strong>Sort Keys</strong> puts the keys of every object in
          alphabetical order. That makes two versions easier to compare.
        </li>
        <li>
          <strong>Validate</strong> only checks the syntax and tells you what
          the JSON contains.
        </li>
      </ul>
      <p>
        Three more modes work on the same text. <strong>Flatten</strong> turns
        nested objects into dot-path keys and back, <strong>Escape</strong>{" "}
        converts text to and from a JSON string, and <strong>JSONPath</strong>{" "}
        picks out values with an expression such as{" "}
        <code>$.store.books[*].title</code>.
      </p>

      <h2>Finding a mistake</h2>
      <p>
        Take this example, where the quotes around a value are missing:
      </p>
      <p>
        <code>{`{ "name": "Aarav", "role": admin }`}</code>
      </p>
      <p>
        The tool reports an invalid symbol at line 1, column 28. Choose{" "}
        <strong>Go to error</strong> and the cursor jumps to that place. The most
        common causes are a comma after the last item, single quotes instead of
        double quotes, and a missing bracket at the end.
      </p>

      <h2>Compare two JSON files</h2>
      <p>
        Sort the keys of both files first, then paste them into the{" "}
        <Link href="/tools/diff-checker">diff checker</Link>. Differences in key
        order disappear and only real changes remain.
      </p>
    </ToolPage>
  );
}
