# Personal-Expence-Tracker

A responsive React web app for logging income and expenses, grouping them by category, and reviewing monthly totals and charts. All data is stored in the browser's LocalStorage, so no server or account is needed.

## Tech stack

- React 18 with hooks and the Context API for state
- Vite 5 for development and builds
- Tailwind CSS v4 for styling
- Recharts 2 for charts
- Browser LocalStorage for persistence

## Requirements

- Node.js 18 or newer, with npm
- For the optional browser tests: Python 3.9 or newer, with pip

## Getting started

```bash
npm install
npm run dev
```

Open the address shown in the terminal, usually http://localhost:5173.

## Build and preview

```bash
npm run build
npm run preview -- --port 4174
```

The production files are written to the `dist/` folder.

## Running the tests

The test script opens the app in a headless browser and runs 27 checks. Start the preview server first (see above), then in a second terminal:

```bash
pip install playwright
python3 -m playwright install chromium
python3 tests/e2e_test.py
```

By default the tests use http://localhost:4174. To test another address, set `BASE_URL`:

```bash
BASE_URL=http://localhost:5173 python3 tests/e2e_test.py
```

On Windows PowerShell, set it first with `$env:BASE_URL="http://localhost:5173"`.

Results are printed in the terminal and saved to `tests/test_results.json`. Each test starts from the same sample data.

## How to use

- Pick a month with the Month control in the header.
- In the New entry form, choose Expense or Income, pick a category, enter an amount and date, then click Add entry.
- To change an entry, click Edit, update the form, and click Save changes. Press Esc to cancel.
- To delete an entry, click Delete. Click Undo in the notification within a few seconds to restore it.
- Click a bar or a pie slice to show only that category.
