export interface HttpStatusEntry {
  code: number;
  name: string;
  category: "1xx" | "2xx" | "3xx" | "4xx" | "5xx";
  description: string;
}

export const HTTP_STATUS_CODES: HttpStatusEntry[] = [
  { code: 100, name: "Continue", category: "1xx", description: "Client should continue with the request body." },
  { code: 101, name: "Switching Protocols", category: "1xx", description: "Server is upgrading the protocol (e.g. WebSocket)." },
  { code: 200, name: "OK", category: "2xx", description: "Standard response for successful HTTP requests." },
  { code: 201, name: "Created", category: "2xx", description: "Request succeeded and a new resource was created." },
  { code: 202, name: "Accepted", category: "2xx", description: "Request accepted for asynchronous processing." },
  { code: 204, name: "No Content", category: "2xx", description: "Request succeeded with no response body." },
  { code: 206, name: "Partial Content", category: "2xx", description: "Delivering only part of the resource (Range request)." },
  { code: 301, name: "Moved Permanently", category: "3xx", description: "Resource has permanently moved to a new URI." },
  { code: 302, name: "Found", category: "3xx", description: "Temporary redirect to another URI." },
  { code: 304, name: "Not Modified", category: "3xx", description: "Cached version is still valid (ETag / If-Modified-Since)." },
  { code: 307, name: "Temporary Redirect", category: "3xx", description: "Temporary redirect preserving the HTTP method." },
  { code: 308, name: "Permanent Redirect", category: "3xx", description: "Permanent redirect preserving the HTTP method." },
  { code: 400, name: "Bad Request", category: "4xx", description: "Malformed syntax or validation failure in request." },
  { code: 401, name: "Unauthorized", category: "4xx", description: "Authentication is required or credentials are invalid." },
  { code: 403, name: "Forbidden", category: "4xx", description: "Authenticated, but lacks permission for this resource." },
  { code: 404, name: "Not Found", category: "4xx", description: "Requested resource could not be found." },
  { code: 405, name: "Method Not Allowed", category: "4xx", description: "HTTP method is not supported on this endpoint." },
  { code: 408, name: "Request Timeout", category: "4xx", description: "Server timed out waiting for the client request." },
  { code: 409, name: "Conflict", category: "4xx", description: "Request conflicts with current state (e.g. duplicate key)." },
  { code: 413, name: "Payload Too Large", category: "4xx", description: "Request body exceeds the server limit." },
  { code: 415, name: "Unsupported Media Type", category: "4xx", description: "Content-Type of the payload is not supported." },
  { code: 422, name: "Unprocessable Content", category: "4xx", description: "Semantically invalid request fields." },
  { code: 429, name: "Too Many Requests", category: "4xx", description: "Rate limit exceeded; check Retry-After header." },
  { code: 500, name: "Internal Server Error", category: "5xx", description: "Unhandled server-side error." },
  { code: 502, name: "Bad Gateway", category: "5xx", description: "Upstream server returned an invalid response." },
  { code: 503, name: "Service Unavailable", category: "5xx", description: "Server is overloaded or down for maintenance." },
  { code: 504, name: "Gateway Timeout", category: "5xx", description: "Upstream server did not respond in time." },
];

export const MIME_TYPES: Array<{ ext: string; mime: string; note: string }> = [
  { ext: ".json", mime: "application/json", note: "JSON data" },
  { ext: ".html", mime: "text/html", note: "HTML document" },
  { ext: ".css", mime: "text/css", note: "Stylesheet" },
  { ext: ".js / .mjs", mime: "text/javascript", note: "JavaScript module" },
  { ext: ".ts", mime: "application/typescript", note: "TypeScript source" },
  { ext: ".xml", mime: "application/xml", note: "XML document" },
  { ext: ".yaml / .yml", mime: "application/yaml", note: "YAML config" },
  { ext: ".txt", mime: "text/plain", note: "Plain text" },
  { ext: ".md", mime: "text/markdown", note: "Markdown document" },
  { ext: ".csv", mime: "text/csv", note: "Comma-separated values" },
  { ext: ".svg", mime: "image/svg+xml", note: "Scalable Vector Graphics" },
  { ext: ".png", mime: "image/png", note: "PNG image" },
  { ext: ".jpg / .jpeg", mime: "image/jpeg", note: "JPEG image" },
  { ext: ".webp", mime: "image/webp", note: "WebP image" },
  { ext: ".pdf", mime: "application/pdf", note: "PDF document" },
  { ext: ".zip", mime: "application/zip", note: "ZIP archive" },
  { ext: ".wasm", mime: "application/wasm", note: "WebAssembly binary" },
  { ext: ".woff2", mime: "font/woff2", note: "Web Open Font Format 2" },
];

export const HTTP_HEADERS_REF: Array<{ header: string; side: "Request" | "Response" | "Both"; description: string }> = [
  { header: "Authorization", side: "Request", description: "Bearer tokens, Basic credentials, or API auth schemes." },
  { header: "Content-Type", side: "Both", description: "Media type of the body (e.g. application/json; charset=utf-8)." },
  { header: "Accept", side: "Request", description: "Media types the client prefers in the response." },
  { header: "Cache-Control", side: "Both", description: "Caching directives like no-store, max-age=3600, stale-while-revalidate." },
  { header: "ETag", side: "Response", description: "Version identifier for conditional caching (If-None-Match)." },
  { header: "Origin", side: "Request", description: "Scheme, host, and port initiating a CORS request." },
  { header: "Access-Control-Allow-Origin", side: "Response", description: "CORS allowed origin (* or specific origin)." },
  { header: "Set-Cookie", side: "Response", description: "Sets HTTP cookies with HttpOnly, Secure, SameSite attributes." },
  { header: "User-Agent", side: "Request", description: "Identifies the client browser, runtime, or HTTP library." },
  { header: "X-Forwarded-For", side: "Request", description: "Original client IP chain behind proxies or load balancers." },
  { header: "Retry-After", side: "Response", description: "Seconds or HTTP-date indicating when to retry after 429/503." },
  { header: "Content-Security-Policy", side: "Response", description: "Restricts scripts, styles, and frames to mitigate XSS." },
];

export const GIT_COMMANDS_REF: Array<{ title: string; command: string; description: string }> = [
  { title: "Undo last commit (keep changes staged)", command: "git reset --soft HEAD~1", description: "Moves HEAD back one commit while keeping staged changes." },
  { title: "Amend last commit message", command: 'git commit --amend -m "New message"', description: "Updates the most recent commit message before pushing." },
  { title: "Interactive rebase last 3 commits", command: "git rebase -i HEAD~3", description: "Squash, reword, or reorder recent local commits." },
  { title: "Stash including untracked files", command: "git stash push -u -m \"wip\"", description: "Saves modified and untracked files onto the stash." },
  { title: "Create and switch to new branch", command: "git switch -c feat/my-feature", description: "Modern alternative to git checkout -b." },
  { title: "Discard unstaged changes in a file", command: "git restore path/to/file", description: "Restores a working-tree file to HEAD." },
  { title: "Clean untracked files (dry run first)", command: "git clean -nd && git clean -fd", description: "Preview then delete untracked files and directories." },
  { title: "Show compact commit graph", command: "git log --oneline --graph --decorate -n 15", description: "Visualizes recent commits and branches." },
  { title: "Cherry-pick a specific commit", command: "git cherry-pick <commit-sha>", description: "Applies a single commit from another branch." },
];

export const REGEX_LIBRARY: Array<{ name: string; pattern: string; flags: string; sample: string }> = [
  { name: "Email Address", pattern: "[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}", flags: "g", sample: "Contact dev@nextnotepad.com or admin@example.org" },
  { name: "HTTP / HTTPS URL", pattern: "https?:\\/\\/[^\\s/$.?#].[^\\s]*", flags: "gi", sample: "Visit https://nextnotepad.com and http://localhost:3000/api" },
  { name: "IPv4 Address", pattern: "\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\b", flags: "g", sample: "Server 192.168.1.4 and 10.0.0.1 (invalid: 999.1.2.3)" },
  { name: "ISO Date (YYYY-MM-DD)", pattern: "\\b\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])\\b", flags: "g", sample: "Due 2026-12-08 or 2026-01-15" },
  { name: "Hex Color (#RGB / #RRGGBB)", pattern: "#(?:[0-9a-fA-F]{3}){1,2}\\b", flags: "g", sample: "Primary #3574F0, Accent #F59E0B, Text #fff" },
  { name: "UUID v4", pattern: "\\b[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\b", flags: "gi", sample: "id: 550e8400-e29b-41d4-a716-446655440000" },
  { name: "Semantic Version (SemVer)", pattern: "\\bv?(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-[0-9A-Za-z.-]+)?(?:\\+[0-9A-Za-z.-]+)?\\b", flags: "g", sample: "Released v1.4.2-beta.1 and 2.0.0" },
  { name: "JWT Token", pattern: "\\beyJ[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\b", flags: "g", sample: "Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.signature" },
];
