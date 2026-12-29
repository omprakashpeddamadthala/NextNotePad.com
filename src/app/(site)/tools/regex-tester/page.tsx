import { ToolPage } from "@/components/site/ToolPage";
import { RegexTesterTool } from "@/components/devTools/toolPagePanels";
import { pageMetadata } from "@/lib/seo/site";

const PATH = "/tools/regex-tester";

export const metadata = pageMetadata(PATH);

export default function RegexTesterPage() {
  return (
    <ToolPage
      path={PATH}
      heading="Regex tester"
      intro="Write a regular expression and see every match, its groups and the replaced text while you type."
      tool={<RegexTesterTool />}
      related={["/tools/json-formatter", "/tools/cron-helper", "/developers"]}
      faq={[
        {
          question: "Which regex flavor does this use?",
          answer:
            "JavaScript. It uses the regex engine of your own browser, so a pattern behaves here exactly as it does in browser code and in Node.js. Python, PHP, Java and Go differ in some details.",
        },
        {
          question: "Is my text uploaded anywhere?",
          answer:
            "No. The tool runs in your browser, so what you paste is not sent to NextNotePad or anyone else. It is gone when you close or reload the page.",
        },
        {
          question: "Why do I only see 250 matches?",
          answer:
            "The list stops at 250 matches so the page stays fast. The replaced text still covers all of your text.",
        },
        {
          question: "How do I use a group in the replacement?",
          answer:
            "Write $1 for the first group, $2 for the second and so on. Use $& for the whole match.",
        },
      ]}
    >
      <h2>How to use it</h2>
      <ol>
        <li>Type a pattern, without slashes around it.</li>
        <li>
          Set the flags. For example, <code>g</code> replaces every match instead
          of the first one, and <code>i</code> ignores upper and lower case.
        </li>
        <li>Paste the text to search. Matches and groups appear below.</li>
        <li>Fill in a replacement to see the changed text.</li>
      </ol>

      <h2>Flags you can use</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Flag</th>
            <th scope="col">Meaning</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><code>g</code></td><td>Replace every match, not only the first</td></tr>
          <tr><td><code>i</code></td><td>Ignore upper and lower case</td></tr>
          <tr><td><code>m</code></td><td><code>^</code> and <code>$</code> match at every line</td></tr>
          <tr><td><code>s</code></td><td>The dot also matches line breaks</td></tr>
          <tr><td><code>u</code></td><td>Full Unicode support</td></tr>
          <tr><td><code>y</code></td><td>Match only where the last match ended</td></tr>
        </tbody>
      </table>

      <h2>An example with groups</h2>
      <p>
        The pattern <code>{String.raw`(\d{4})-(\d{2})-(\d{2})`}</code> finds dates such
        as 2026-12-29 and splits them into year, month and day. With the
        replacement <code>$3/$2/$1</code> the date becomes 29/12/2026.
      </p>
      <p>
        The buttons at the top fill in ready patterns for email addresses, web
        links, IP addresses, dates, colors, UUIDs and version numbers. Treat them
        as a starting point, because real data often has exceptions.
      </p>
    </ToolPage>
  );
}
