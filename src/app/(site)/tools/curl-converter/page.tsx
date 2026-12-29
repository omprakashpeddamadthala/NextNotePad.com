import Link from "next/link";
import { ToolPage } from "@/components/site/ToolPage";
import { CurlConverterTool } from "@/components/devTools/toolPagePanels";
import { pageMetadata } from "@/lib/seo/site";

const PATH = "/tools/curl-converter";

export const metadata = pageMetadata(PATH);

export default function CurlConverterPage() {
  return (
    <ToolPage
      path={PATH}
      heading="cURL converter"
      intro="Turn a cURL command into code for JavaScript, Python, Go, PHP or HTTPie."
      tool={<CurlConverterTool />}
      related={["/tools/json-formatter", "/tools/jwt-decoder", "/developers"]}
      faq={[
        {
          question: "Does this send the request?",
          answer:
            "No. It only rewrites the command as code. Nothing is sent to the address in it.",
        },
        {
          question: "Which cURL options does it understand?",
          answer:
            "The method (-X), headers (-H) and the request body (-d, --data, --data-raw and --data-binary), including commands split over several lines. Other options, such as -u for a login or -F for file uploads, are ignored, so add those by hand.",
        },
        {
          question: "Is my command uploaded anywhere?",
          answer:
            "No. The tool runs in your browser, so what you paste is not sent to NextNotePad or anyone else. It is gone when you close or reload the page.",
        },
        {
          question: "Can I copy a request from my browser?",
          answer:
            "Yes. Open the developer tools, go to Network, right-click a request and choose Copy as cURL. On Windows, pick the bash version.",
        },
      ]}
    >
      <h2>Supported output</h2>
      <ul>
        <li>JavaScript with <code>fetch()</code> or Axios</li>
        <li>Python with the requests library</li>
        <li>Go with the standard library</li>
        <li>PHP with its cURL extension</li>
        <li>HTTPie for the command line</li>
      </ul>

      <h2>An example</h2>
      <p>This command sends a small JSON body:</p>
      <p>
        <code>{`curl -X POST https://api.example.com/items -H "Content-Type: application/json" -d '{"ok":true}'`}</code>
      </p>
      <p>
        Paste it above and choose a language. The method, address, headers and
        body are carried over, ready to copy into your project.
      </p>

      <h2>Before you share the code</h2>
      <p>
        Commands copied from a browser often contain your session cookie or an{" "}
        <code>Authorization</code> header. Remove them, or replace them with a
        variable, before you put the code in a repository or a chat. If the header
        holds a JWT, the <Link href="/tools/jwt-decoder">JWT decoder</Link> shows
        what is in it.
      </p>
    </ToolPage>
  );
}
