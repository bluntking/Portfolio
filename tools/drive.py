#!/usr/bin/env python3
"""
Dual-mode Google Drive artifact sync for Sahil Gupta's portfolio.

Reads `src/data/projects.json`, queries each project's configured Google Drive
folder (skipping `REPLACE_WITH_*` placeholders), classifies files by kind, and
writes `src/data/drive.ts`.

Mode 1 (Primary): Official Google Drive API v3 when `GOOGLE_DRIVE_API_KEY` is set.
Mode 2 (Fallback): Public `embeddedfolderview` HTML scraping when no API key is set.
"""

from __future__ import annotations

import html
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
PROJECTS_JSON_PATH = ROOT_DIR / "src" / "data" / "projects.json"
DRIVE_TS_PATH = ROOT_DIR / "src" / "data" / "drive.ts"

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36"
)

PDF_EXTS = {".pdf"}
SLIDES_EXTS = {".ppt", ".pptx", ".odp", ".key"}
SHEET_EXTS = {".xls", ".xlsx", ".xlsm", ".csv", ".tsv", ".ods", ".numbers"}
DOC_EXTS = {".doc", ".docx", ".txt", ".md", ".rtf", ".odt"}
VIDEO_EXTS = {".mp4", ".mov", ".webm", ".mkv", ".avi", ".m4v"}
IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".avif"}


def classify_file(name: str, mime_type: str = "") -> str:
    """Classify a Drive file into one of the frontend DriveFileKind values."""
    mime = mime_type.lower().strip()
    if mime == "application/pdf":
        return "pdf"
    if mime in {
        "application/vnd.google-apps.presentation",
        "application/vnd.ms-powerpoint",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    }:
        return "slides"
    if mime in {
        "application/vnd.google-apps.spreadsheet",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "text/csv",
    }:
        return "sheet"
    if mime in {
        "application/vnd.google-apps.document",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "text/plain",
    }:
        return "doc"
    if mime.startswith("video/"):
        return "video"
    if mime.startswith("image/"):
        return "image"

    ext = Path(name).suffix.lower()
    if ext in PDF_EXTS:
        return "pdf"
    if ext in SLIDES_EXTS:
        return "slides"
    if ext in SHEET_EXTS:
        return "sheet"
    if ext in DOC_EXTS:
        return "doc"
    if ext in VIDEO_EXTS:
        return "video"
    if ext in IMAGE_EXTS:
        return "image"
    return "other"


def fetch_via_api(folder_id: str, api_key: str) -> list[dict[str, Any]]:
    """Fetch folder contents using Google Drive API v3."""
    query = f"'{folder_id}' in parents and trashed=false"
    params = urllib.parse.urlencode(
        {
            "q": query,
            "fields": "files(id,name,mimeType,size,modifiedTime)",
            "orderBy": "name",
            "pageSize": "100",
            "supportsAllDrives": "true",
            "includeItemsFromAllDrives": "true",
            "key": api_key,
        }
    )
    url = f"https://www.googleapis.com/drive/v3/files?{params}"
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=20) as resp:
        payload = json.loads(resp.read().decode("utf-8"))

    results: list[dict[str, Any]] = []
    for item in payload.get("files", []):
        mime_type = item.get("mimeType", "")
        if mime_type == "application/vnd.google-apps.folder":
            continue
        file_id = str(item.get("id", "")).strip()
        name = str(item.get("name", "")).strip()
        if not file_id or not name:
            continue

        entry: dict[str, Any] = {
            "id": file_id,
            "name": name,
            "kind": classify_file(name, mime_type),
        }
        size_raw = item.get("size")
        if size_raw is not None:
            try:
                entry["sizeBytes"] = int(size_raw)
            except (TypeError, ValueError):
                pass
        modified = item.get("modifiedTime")
        if isinstance(modified, str) and modified.strip():
            entry["modifiedTime"] = modified.strip()

        results.append(entry)

    return results


class EmbeddedFolderViewParser(HTMLParser):
    """HTML parser for Drive's embeddedfolderview that tracks nested <div> depth."""

    VOID_TAGS = frozenset(
        {
            "area",
            "base",
            "br",
            "col",
            "embed",
            "hr",
            "img",
            "input",
            "link",
            "meta",
            "param",
            "source",
            "track",
            "wbr",
        }
    )
    DRIVE_FILE_URL_RE = re.compile(
        r"https?://(?:drive|docs)\.google\.com/[^\"']*/d/([A-Za-z0-9_-]+)",
        re.IGNORECASE,
    )

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.entries: list[dict[str, Any]] = []
        self._seen_ids: set[str] = set()
        self._reset_entry()

    def _reset_entry(self) -> None:
        self._in_entry = False
        self._entry_div_depth = 0
        self._entry_id = ""
        self._entry_href_id = ""
        self._entry_is_folder = False
        self._in_title = False
        self._title_depth = 0
        self._title_parts: list[str] = []

    def _finalize_entry(self) -> None:
        file_id = (self._entry_id or self._entry_href_id).strip()
        raw_name = "".join(self._title_parts)
        name = re.sub(r"\s+", " ", html.unescape(raw_name)).strip()

        if (
            not self._entry_is_folder
            and file_id
            and name
            and file_id not in self._seen_ids
        ):
            self._seen_ids.add(file_id)
            self.entries.append(
                {
                    "id": file_id,
                    "name": name,
                    "kind": classify_file(name),
                }
            )
        self._reset_entry()

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag = tag.lower()
        attrs_dict = {k.lower(): (v or "") for k, v in attrs}
        classes = set(attrs_dict.get("class", "").split())

        if not self._in_entry:
            if tag == "div" and "flip-entry" in classes:
                self._in_entry = True
                self._entry_div_depth = 1
                raw_id = attrs_dict.get("id", "").strip()
                if raw_id.startswith("entry-"):
                    self._entry_id = raw_id[len("entry-") :].strip()
                if (
                    "flip-entry-folder" in classes
                    or attrs_dict.get("data-type", "").lower() == "folder"
                    or attrs_dict.get("aria-label", "").lower() == "folder"
                ):
                    self._entry_is_folder = True
            return

        if tag == "div":
            self._entry_div_depth += 1

        if (
            "flip-entry-folder" in classes
            or attrs_dict.get("data-type", "").lower() == "folder"
            or attrs_dict.get("aria-label", "").lower() == "folder"
        ):
            self._entry_is_folder = True

        if tag == "a":
            href = attrs_dict.get("href", "")
            href_lower = href.lower()
            if "/drive/folders/" in href_lower or "folderview" in href_lower:
                self._entry_is_folder = True
            elif not self._entry_href_id:
                match = self.DRIVE_FILE_URL_RE.search(href)
                if match:
                    self._entry_href_id = match.group(1)

        if "flip-entry-title" in classes and not self._in_title:
            if tag not in self.VOID_TAGS:
                self._in_title = True
                self._title_depth = 1
        elif self._in_title and tag not in self.VOID_TAGS:
            self._title_depth += 1

    def handle_data(self, data: str) -> None:
        if self._in_entry and self._in_title:
            self._title_parts.append(data)

    def handle_endtag(self, tag: str) -> None:
        if not self._in_entry:
            return
        tag = tag.lower()

        if self._in_title and tag not in self.VOID_TAGS:
            self._title_depth -= 1
            if self._title_depth <= 0:
                self._in_title = False
                self._title_depth = 0

        if tag == "div":
            self._entry_div_depth -= 1
            if self._entry_div_depth <= 0:
                self._finalize_entry()

    def close(self) -> None:
        super().close()
        if self._in_entry:
            self._finalize_entry()


def parse_embedded_view_html(raw_html: str) -> list[dict[str, Any]]:
    """Parse public Drive embeddedfolderview HTML into sorted file entries."""
    parser = EmbeddedFolderViewParser()
    parser.feed(raw_html)
    parser.close()

    results = list(parser.entries)
    results.sort(key=lambda item: item["name"].lower())
    return results


def fetch_via_embedded_view(folder_id: str) -> list[dict[str, Any]]:
    """Fallback scraper for public Drive folders via embeddedfolderview."""
    url = f"https://drive.google.com/embeddedfolderview?id={urllib.parse.quote(folder_id)}#list"
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=20) as resp:
        raw_html = resp.read().decode("utf-8", errors="replace")

    return parse_embedded_view_html(raw_html)


def is_placeholder(folder_id: str) -> bool:
    return not folder_id or folder_id.startswith("REPLACE_WITH_")


def format_drive_ts(manifest: dict[str, list[dict[str, Any]]]) -> str:
    lines = [
        "// Auto-generated by tools/drive.py. Do not edit manually.",
        "import type { DriveManifest } from '../types';",
        "",
        "export const driveFiles: DriveManifest = {",
    ]

    for slug, files in manifest.items():
        slug_lit = json.dumps(slug)
        if not files:
            lines.append(f"  {slug_lit}: [],")
            continue

        lines.append(f"  {slug_lit}: [")
        for f in files:
            lines.append("    {")
            lines.append(f"      id: {json.dumps(f['id'])},")
            lines.append(f"      name: {json.dumps(f['name'])},")
            lines.append(f"      kind: {json.dumps(f['kind'])},")
            if "sizeBytes" in f:
                lines.append(f"      sizeBytes: {f['sizeBytes']},")
            if "modifiedTime" in f:
                lines.append(f"      modifiedTime: {json.dumps(f['modifiedTime'])},")
            lines.append("    },")
        lines.append("  ],")

    lines.append("};")
    lines.append("")
    return "\n".join(lines)


def main() -> int:
    if not PROJECTS_JSON_PATH.exists():
        print(f"[drive.py] Missing {PROJECTS_JSON_PATH}", file=sys.stderr)
        return 1

    with PROJECTS_JSON_PATH.open("r", encoding="utf-8") as fh:
        projects = json.load(fh)

    api_key = os.environ.get("GOOGLE_DRIVE_API_KEY", "").strip()
    mode_label = "Drive API v3" if api_key else "embeddedfolderview fallback"
    print(f"[drive.py] Sync mode: {mode_label}")

    manifest: dict[str, list[dict[str, Any]]] = {}

    for project in projects:
        slug = str(project.get("slug", "")).strip()
        folder_id = str(project.get("driveFolderId", "")).strip()
        if not slug:
            continue

        if is_placeholder(folder_id):
            print(f"[drive.py] {slug}: skipped (placeholder driveFolderId)")
            manifest[slug] = []
            continue

        try:
            if api_key:
                files = fetch_via_api(folder_id, api_key)
            else:
                files = fetch_via_embedded_view(folder_id)
            print(f"[drive.py] {slug}: synced {len(files)} file(s)")
            manifest[slug] = files
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError) as exc:
            print(f"[drive.py] {slug}: sync failed gracefully ({exc}); preserving []")
            manifest[slug] = []
        except Exception as exc:  # noqa: BLE001
            print(f"[drive.py] {slug}: unexpected error ({exc}); preserving []")
            manifest[slug] = []

    DRIVE_TS_PATH.write_text(format_drive_ts(manifest), encoding="utf-8")
    print(f"[drive.py] Wrote {DRIVE_TS_PATH.relative_to(ROOT_DIR)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
