# Sahil Gupta — Portfolio

Editorial portfolio built with Vite, React, TypeScript, and plain CSS, hosted on GitHub Pages with automated Google Drive artifact syncing.

## Local development

```bash
npm install
npm run dev
```

To test the production build locally:

```bash
npm run build
npm run preview
```

## Connecting Google Drive folders

1. Create a Google Drive folder for each project and set its sharing permission to **Anyone with the link can view**.
2. Copy the folder ID from the Drive URL (`https://drive.google.com/drive/folders/<FOLDER_ID>`).
3. Replace the `REPLACE_WITH_*` value in `src/data/projects.json` for that project's `driveFolderId`.
4. Update `src/data/contact.ts` with your email, LinkedIn URL, GitHub URL, and `resumeDriveFileId`.
5. Run `python3 tools/drive.py` (or `npm run sync:drive`) locally to populate `src/data/drive.ts`, or push to `main` so GitHub Actions syncs it automatically.

### Optional API key for faster, richer Drive sync

`tools/drive.py` works out of the box with public Drive folders using Drive's `embeddedfolderview` endpoint. If you want file sizes and modification timestamps via the official Google Drive API v3:

1. Create a Google Cloud API key restricted to the Google Drive API.
2. Add it as a repository secret named `GOOGLE_DRIVE_API_KEY` under **Settings → Secrets and variables → Actions**.

## Adding cover media

Place screenshots or 10–15 second MP4 recordings inside `public/media/` and set `coverMedia` in `src/data/projects.json`:

```json
"coverMedia": {
  "type": "video",
  "src": "media/campusfold-demo.mp4",
  "poster": "media/campusfold-poster.png"
}
```

Use `"type": "image"` for static spreads or `"type": "none"` to keep the typographic preview plate.

## Adding a fourth project

1. Append a new entry to `src/data/projects.json` with a unique `slug`, `index` (`"04"`), `title`, `track` (`"Finance & Strategy"` or `"Product & Tech"`), `year`, `summary`, `problem`, `approach`, `outcomes`, `tools`, `links`, `coverMedia`, and `driveFolderId`.
2. When `src/data/projects.json` contains 4 or more projects, the track filter bar in the Work view renders automatically.
3. Run `npm run sync:drive` and `npm run build` to verify.

## Triggering a manual Drive sync and deploy

Open the **Actions** tab in GitHub, select **Sync Drive & Deploy to GitHub Pages**, and click **Run workflow**. A scheduled workflow also runs daily at `00:00 UTC`.
