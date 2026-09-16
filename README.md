# Screenshot Memory

A small, solo-use workflow for the AI Engineer Intern assignment. Put screenshots in one Google Drive folder; a Google Apps Script sends new images to Gemini 3.8 Flash and writes searchable descriptions, visible text, tags, and source links into a Google Sheet. It leaves the original images untouched and never sends messages to anyone.

## What it does

1. A 15-minute Apps Script trigger scans **Screenshot Memory Inbox**.
2. Gemini describes each new PNG, JPEG, or WebP image as structured JSON.
3. The script adds one searchable row to **Screenshot Memory Index**.
4. The file ID prevents duplicate rows. Failed calls are retried on the next run.

The first version handles ten new images per run, up to 10 MB each. It scans only the selected folder, not all of Drive or its subfolders.

## Setup

1. Get a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey). Gemini 3.8 Flash has a [free tier](https://ai.google.dev/gemini-api/docs/pricing).
2. Create a **standalone** project at [Google Apps Script](https://script.google.com/home/projects/create). Replace the starter `Code.gs` contents with this folder's [`Code.gs`](Code.gs).
3. In **Project Settings → Script properties**, add `GEMINI_API_KEY` with your key. Do not paste the key into the code or a screenshot.
4. Select `setupScreenshotMemory` in the function menu and click **Run**. Authorize the Drive, Sheets, external-request, and trigger permissions. The function creates the inbox folder, index spreadsheet, and 15-minute trigger. Its execution log prints both links.
5. Upload a test PNG or JPEG **you created** to the new Drive folder. Run `processScreenshotFolder` once manually, then open the index spreadsheet. Search its rows with Ctrl+F or a column filter.

To use an existing folder or spreadsheet, set `SCREENSHOT_FOLDER_ID` or `INDEX_SPREADSHEET_ID` in Script properties **before** running setup. The spreadsheet must be yours to edit. The script will create a `Screenshots` tab without overwriting other tabs. If that tab already exists, it must have the expected headers.

Running setup again reuses the same folder and spreadsheet and replaces only its own scheduled trigger.

## Demo for the assignment

Create three harmless screenshots yourself: for example, an error message, a design reference, and a chart with a visible title. Show the images in Drive, run the script in the Apps Script editor, and show the resulting Sheet rows and a search for a term that was visible in one screenshot. Capture screenshots of those steps and a separate GIF of the full before/after. Do not claim the workflow is live until it has actually run in your account.

The recently released capability is Gemini 3.8 Flash's image understanding and structured output. The pain is that individual employees lose useful information in folders of generically named screenshots. This is a script joining existing tools, without a hosted frontend/backend or visual workflow builder.

## Limits and privacy

- The model can misread tiny text. The index is a finding aid; the linked original remains the source of truth.
- Unsupported formats and subfolders are ignored. Images over 10 MB are logged as skipped.
- API errors leave the image unindexed so the next run can retry it. See **Executions** in Apps Script for the error.
- Google's Gemini [free-tier pricing page](https://ai.google.dev/gemini-api/docs/pricing) says free-tier content may be used to improve its products. Use self-created, non-confidential images for the assignment demo. Do not upload private client screenshots under this free-tier setup.
- The script does not rename, move, delete, or share source images.

## Local check

With Node.js installed, run `node tests/smoke.test.js`. These tests mock Google services and Gemini to check indexing, deduplication, skipped files, and failed-call retries. They do **not** prove a live Google connection; the manual run above does.
