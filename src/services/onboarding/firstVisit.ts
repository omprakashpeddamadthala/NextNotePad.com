const VISITED_KEY = "np-visited";

/** True once per browser. Someone who later deletes every note is not asked again. */
export function takeFirstVisit(): boolean {
  try {
    if (window.localStorage.getItem(VISITED_KEY)) return false;
    window.localStorage.setItem(VISITED_KEY, "1");
    return true;
  } catch {
    // Without storage every visit would look like the first one.
    return false;
  }
}

export const SAMPLE_NOTE_NAME = "Welcome.md";

export function sampleNote(newFileKeys: string): string {
  return `# Welcome to NextNotePad

This note is a small **runbook**: steps and commands you can copy. Add a value with **Edit values** above, then choose **Dev** to see it filled in.

## Restart a server

\`\`\`bash
ssh {{user}}@{{host}}
sudo systemctl restart app
\`\`\`

## Things to try

- [ ] Press **${newFileKeys || "File → New File"}** and start typing
- [ ] Press **Ctrl+P** to find files, commands and tools
- [ ] Paste some JSON and see what is offered
- [ ] Click **Today** to start a daily log

Write \`[[another note]]\` to link notes, and \`#tag\` to group them.

Your notes are saved in this browser. Delete this one whenever you like, it won't come back.
`;
}
