<img src="design/JtrackerLogo.svg" alt="Jtracker logo" width="120">

# Jtracker

A job-application tracker for people who apply a lot. Type a company, see
whether you've applied there before, add the new one, and know which
applications are due for a follow-up.

**Live demo:** <https://jtracker.fredtranfield.com> (sample data; your
changes stay in your browser)

**Storybook:** <https://jtracker-storybook.fredtranfield.com> (every
component, with its interaction tests and accessibility checks)

![Jtracker with sample data: the form shows earlier applications to the company being typed, one of them skipped, each with its age; below, the Rejected tab lists rejections with their date applied, date modified and how many days each took](docs/screenshot.png)

## Why I built it

My job search outgrew a spreadsheet. Nearly 300 applications in, two
questions kept costing me time: *Have I already applied here?* and *Who
should I follow up with today?* A spreadsheet can answer both, slowly.
Jtracker answers them as you type.

It's also a design-engineering exercise: designed in Figma and **in code**, built in React
and TypeScript, and styled with [octet-scss](https://github.com/ptoly/octet-scss),
my own 8-point grid SCSS framework.

## What it does

- **Check and add in one step.** Start typing a company name. If you've
  applied there before, your past applications appear under the field.
  Matching is forgiving: case, punctuation and suffixes like Inc or LLC
  don't matter.
- **Remember the roles you passed on.** Tick **Skipped** beside Add
  Application to record a role you saw but didn't apply for. The next time
  you type that company, it shows up with the rest, marked *Skipped*.
- **Follow-up reminders.** An application is due for a follow-up when it's
  still *Applied*, its status has never changed, and it's 10 or more days
  old. Due rows are flagged and collected in their own tab.
- **How long things take.** Changing a status sets the row's *Date
  Modified* to today. Age counts the days since you applied until then,
  and stops there, so a rejection shows how long it took to hear back.
- **Tabs with counts.** View all, Applied, Needs Follow Up, Rejected,
  Interviewed and Skipped, each with its number; a *Show* menu on smaller
  screens.
- **A summary that answers "how am I doing?"** The page title shows how
  many jobs you applied for and how many you skipped; together they make
  the View all total.
- **Fast updates.** Change a status right in the table, and it's dated
  for you. Everything else is one Edit away.
- **Your own position list.** Pick positions from the ones you've used,
  add new ones, rename or hide them.

## Your data stays yours

There's no Jtracker server. Data goes from your browser to a place you
control:

| Storage | Where your data lives | Browsers |
| --- | --- | --- |
| **Demo** | This browser only, seeded with fictional sample data. Reset any time. | All |
| **CSV file** | A `.csv` file on your computer that you open once. Jtracker reads and saves it directly. | Chrome, Edge, Opera (desktop) |
| **Google Sheets** | A Google Sheet you choose. Jtracker asks for access to that one file only (`drive.file`). | All |

In browsers that can't save to a file (Safari, Firefox), **Import CSV**
loads a file into the demo's browser storage, and **Export CSV** downloads
your applications in the same columns. Export works in every browser.

Age and follow-up status are calculated each time the app loads, never
stored, so they're always current. (Files from earlier versions, with a
*Followed Up* column, still work: it's read as Date Modified.)

## Design decisions

- **16px minimum text.** Including table cells and form fields.
- **3:1 control borders.** Inputs and selects use a border that meets WCAG
  1.4.11 against the page (`#8b929f`, 3.05:1). Many popular UI kits ship
  field borders around 1.5:1.
- **48px minimum targets** for buttons and icon buttons, above Apple's 44px
  guideline and WCAG 2.5.8's 24px.
- **Explicit over minimal.** Required fields keep their asterisks, optional
  ones say so, and helper text spells out defaults. A form you use dozens of
  times a day shouldn't make you guess.
- **Delete sits before Edit.** Stray clicks land on the last icon in a row,
  so the destructive action isn't there. Delete also asks to confirm.
- **No pure white or black.** Surfaces use a near-white (`#fcfcfd`) and
  text a near-black, which is easier on the eyes over long sessions.
- **One source of truth for style.** Colors are tokens shared with the
  Figma file as variables. Spacing lives in one file and steps on an 8pt
  grid, following [octet's conventions](https://github.com/ptoly/octet-scss/blob/main/CONVENTIONS.md).
- **Native first.** Real `<table>`, `<select>` and `<button>` elements,
  with ARIA only where HTML runs out. Changes are announced to screen
  readers through polite live regions.

## Built with

React 19 · TypeScript (strict) · Vite · Sass with
[octet-scss](https://www.npmjs.com/package/octet-scss) · Downshift
(position combobox) · Storybook with the a11y addon · Vitest

## Run it locally

Requires Node 20.19 or later (built on Node 24).

```bash
npm install
npm run dev          # http://localhost:5173
npm run storybook    # component library at http://localhost:6006
npm test             # unit tests
```

Without any setup, the app runs in demo mode. Opening a CSV file needs no
setup either.

### Everyday use without a dev server

For your own job search, you don't need a dev server running all day.
Jtracker builds to static files, so any local web server can serve them:

```bash
npm run build:local  # CSV-only build in dist-local/ (ignored by Git)
```

Serve `dist-local/` over **HTTPS**: the browser only lets a page open and
save a file on a secure connection (localhost is the exception). With
[Laravel Herd](https://herd.laravel.com) (or Valet):

```bash
cd dist-local
herd link jtracker     # https://jtracker.test …
herd secure jtracker   # … once it has a certificate
```

Open the site and pick your CSV once; the browser remembers it for that
address. After changing the code, run `npm run build:local` again and reload.
It's a separate folder from `dist/`, which the hosted demo's deploy rebuilds.

### Optional: Google Sheets

1. In [Google Cloud](https://console.cloud.google.com), create a project and
   enable the **Google Sheets API**, **Google Picker API** and **Google Drive
   API**.
2. Set up the OAuth consent screen (External, Testing) and add yourself as a
   test user. Add the scope `.../auth/drive.file` only.
3. Create an OAuth client (Web application) with your dev URL as an
   authorized JavaScript origin.
4. Create an API key restricted to the Picker API and your site.
5. Copy `.env.example` to `.env.local` and fill in the client ID, API key
   and project number.

The browser-only Google sign-in expires hourly, so on longer sessions you'll
be asked to reconnect. That's a limit of signing in without a server, and
the main reason the CSV option exists.

## Project structure

```
src/
  components/   UI components, one folder each, with Storybook stories
  lib/          Pure logic: dates, follow-up rules, company matching
  storage/      StorageAdapter plus demo, CSV and Google Sheets adapters
  styles/
    theme/      Tokens, typography, shared spacing and layout
    components/ One BEM partial per component
design/         Figma mockups the UI was built against
```

The UI only talks to storage through `StorageAdapter`, so a new backend
is one new file.

## License

MIT
