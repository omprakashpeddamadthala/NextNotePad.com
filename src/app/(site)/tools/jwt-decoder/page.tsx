import { ToolPage } from "@/components/site/ToolPage";
import { JwtTool } from "@/components/devTools/toolPagePanels";
import { pageMetadata } from "@/lib/seo/site";

const PATH = "/tools/jwt-decoder";

export const metadata = pageMetadata(PATH);

export default function JwtDecoderPage() {
  return (
    <ToolPage
      path={PATH}
      heading="JWT decoder"
      intro="Paste a JSON Web Token to read its header and payload, and see whether it has expired."
      tool={<JwtTool />}
      related={["/tools/json-formatter", "/tools/curl-converter", "/security"]}
      faq={[
        {
          question: "Is it safe to paste a token here?",
          answer:
            "The token is decoded in your browser and is not sent anywhere. A live token still works like a password, so avoid sharing your screen, and prefer an expired or test token when you can.",
        },
        {
          question: "Does this check the signature?",
          answer:
            "No. It only reads what is inside the token. A decoded token can be forged, so your server must always verify the signature before trusting it.",
        },
        {
          question: "Is the content of a JWT encrypted?",
          answer:
            "Usually not. The payload is only encoded, so anyone who has the token can read it. Never put passwords or other secrets in it.",
        },
        {
          question: "Which algorithms can it sign with?",
          answer:
            "HS256, HS384 and HS512, which use a shared secret. That is meant for making test tokens.",
        },
      ]}
    >
      <h2>What is inside a token</h2>
      <p>A JWT has three parts, separated by dots:</p>
      <ol>
        <li>
          <strong>Header:</strong> which algorithm signed the token, for example{" "}
          <code>HS256</code>.
        </li>
        <li>
          <strong>Payload:</strong> the claims, meaning the actual data.
        </li>
        <li>
          <strong>Signature:</strong> proves that nobody changed the first two
          parts, if you verify it with the right key.
        </li>
      </ol>

      <h2>Claims you will often see</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Claim</th>
            <th scope="col">Meaning</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><code>sub</code></td><td>Who the token is about, often a user ID</td></tr>
          <tr><td><code>iss</code></td><td>Who issued it</td></tr>
          <tr><td><code>aud</code></td><td>Who it is meant for</td></tr>
          <tr><td><code>iat</code></td><td>When it was issued, in Unix seconds</td></tr>
          <tr><td><code>exp</code></td><td>When it expires, in Unix seconds</td></tr>
        </tbody>
      </table>
      <p>
        If the token has an <code>exp</code> claim, the tool compares it with your
        device&apos;s clock and shows Active or Expired. That is the first thing to
        check when an API suddenly answers with 401.
      </p>

      <h2>Make a test token</h2>
      <p>
        Switch to <strong>Sign / Generate JWT</strong>, edit the payload, choose an
        algorithm and enter a secret. Use a made-up secret here, not the one from
        your live system.
      </p>
    </ToolPage>
  );
}
