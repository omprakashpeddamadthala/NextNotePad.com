# NextNotePad.com

A fast, Notepad++-style text editor that runs in the browser, built with Next.js. Anyone can write as a guest, with notes kept in their own browser. Signing in with Google stores notes, folders and settings in the user's own Google Drive.

![How NextNotePad saves notes: guests save to browser storage, signed-in users save to Google Drive after a session check](docs/architecture.svg)

Guest notes are saved only in the browser. Signed-in notes go to Google Drive, and the database holds only accounts, daily activity times and AI settings. The AI tools send the selected text to Google Gemini.

## Features

- **Editor**: Monaco (the VS Code editor) with tabs, split view, a diff viewer and 9 themes
- **Files**: nested folders, multiple workspaces, search and replace, Quick Open, Command Palette, recycle bin, ZIP import and export
- **Google Drive**: every note is a real file in the user's Drive, with version history and an optional copy in a local folder
- **Writing tools**: Markdown preview, templates, daily notes, calendar and goals, spell check, voice typing
- **Developer tools**: formatters, JSON/XML/YAML tree view, regex tester, JWT, cURL and more at `/dev-tools`
- **AI tools**: grammar fixes, Markdown conversion and a prompt assistant, using Google Gemini
- **Privacy**: passphrase encryption for files and folders, plus an app password lock for signed-in users
- **Admin Panel**: manage users and the site-wide Gemini key
- **Installable**: works as a PWA, and offline after the first visit

## Tech stack

| Part                | Choice                                                             |
| ------------------- | ------------------------------------------------------------------ |
| Framework           | Next.js 15 (App Router), React 19, TypeScript                      |
| Styling             | Tailwind CSS 4, shadcn/ui (Radix)                                  |
| Editor              | Monaco Editor                                                      |
| State               | Zustand, TanStack React Query                                      |
| Database            | PostgreSQL with Prisma 7                                           |
| Sign-in and storage | Google OAuth 2.0, JWT session cookie (`jose`), Google Drive API v3 |
| AI                  | Google Gemini (`@google/genai`)                                    |
| Hosting             | Docker image built by GitHub Actions                               |

## Getting started

You need Node.js 22 and a PostgreSQL database.

1. Install the packages. This also generates the Prisma client.

   ```bash
   npm install
   ```

2. Create your settings file and fill it in.

   ```bash
   cp .env.example .env.local
   ```

   | Variable                                   | What it is                                                                                                                                                 |
   | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `DATABASE_URL`                             | PostgreSQL address, e.g. `postgresql://user:password@localhost:5432/nextnotepad`. Put this one in `.env`, because the Prisma commands read only that file. |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID (Web application)                                                               |
   | `GOOGLE_REDIRECT_URI`                      | Must match an authorized redirect URI on that client. Locally: `http://localhost:3000/api/auth/google/callback`                                            |
   | `JWT_SECRET`                               | Required. Signs session cookies; without it, the live app does not start. Generate one with `openssl rand -base64 32`                           |
   | `ADMIN_EMAIL`                              | The Google account that is always an admin                                                                                                                 |
   | `GEMINI_API_KEY`, `GEMINI_MODEL`           | Optional. Can also be set in the Admin Panel                                                                                                               |

   Guest Mode works without the Google and Gemini values.

3. Create the tables in a new, empty database. Don't run this on a database that already has data, because it can offer to delete tables.

   ```bash
   npx prisma db push
   ```

   The files in `prisma/migrations` were made for SQLite, so `prisma migrate` doesn't work with PostgreSQL here.

4. Start the app and open [http://localhost:3000](http://localhost:3000).

   ```bash
   npm run dev
   ```

Never commit `.env` or `.env.local`.

## Commands

| Command                  | What it does                            |
| ------------------------ | --------------------------------------- |
| `npm run dev`            | Start the development server            |
| `npm run build`          | Production build                        |
| `npm start`              | Run the production build                |
| `npm run lint`           | Check the code with ESLint              |
| `npx tsc --noEmit`       | Check types                             |
| `npm run test:<name>`    | Run one test suite (names below)        |
| `npm run seo:audit`      | Check the public pages for SEO problems |
| `npm run generate:icons` | Rebuild the app icons                   |

Test suites: `contrast`, `daily-log`, `dev-tools`, `dictation`, `drive`, `drive-cache`, `goals`, `last-note`, `local-mirror`, `lock`, `note-export`, `save-status`, `seo`, `shortcuts`, `smart-paste`, `snippets`, `spellcheck`, `templates`, `text-tools`, `tree-view`. The Drive suites use a fake Drive, so they never touch real files.

## Project structure

```text
src/
  app/            Pages and API routes
    (app)/        The editor
    (site)/       Public pages: features, tools, FAQ, guides, security
    api/          admin, ai, auth, files, folders, lock, settings, workspace(s)
  components/     UI, one folder per area; shared pieces in ui/
  hooks/          React hooks
  lib/            Shared code: Drive, auth, lock, AI, database, Monaco themes, SEO
  providers/      App-wide React providers
  services/       Features: storage, search, text and developer tools, goals, templates
  store/          Zustand stores
  styles/         Theme colors
  types/          Shared types
prisma/           Database schema and migrations
public/           Icons, spell-check dictionary, service worker
scripts/          Build helpers, Drive tests, SEO tools
docs/             Architecture diagram and SEO research
project_specs.md  Project blueprint and task history
```

Start with [`src/services/storage/activeRepository.ts`](src/services/storage/activeRepository.ts). It decides whether a note is saved in the browser or in Google Drive.

## Where data is stored

**PostgreSQL**: `User` (account, Google tokens, admin and lock settings) and `AppConfig` (Gemini key and model).

**Google Drive** holds everything else for signed-in users:

```text
NextNotePad.com/
├── .appConfig.json        settings, recent files, favorites, active workspace
└── Workspaces/
    └── <Workspace name>/
        ├── .workspace.json
        └── folders and files
```

## Docker and CI

```bash
docker compose up --build
```

This builds the image and serves the app on port 3000. Set `DATABASE_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` and `JWT_SECRET` in your shell or `.env` first.

The published image contains no settings, because it is public. Your server has to pass in the same five values. Without `DATABASE_URL` or `JWT_SECRET` the app stops at start and the log says which one is missing.

GitHub Actions checks types, lint and the build on every pull request and push to `main`. Pushes to `main` also publish the Docker image to Docker Hub.

## License

This repository has no license file yet.
