#!/usr/bin/env bash

set -euo pipefail

SOURCE_DIR="${1:-/Users/florian/Desktop/RIP Sora 1.0}"
TARGET_DIR="${2:-media}"

mkdir -p "$TARGET_DIR"

python3 - "$SOURCE_DIR" "$TARGET_DIR" <<'PY'
import hashlib
import json
import re
import shutil
import sys
import unicodedata
from pathlib import Path
from datetime import datetime, timezone

source = Path(sys.argv[1])
target = Path(sys.argv[2])
target.mkdir(parents=True, exist_ok=True)

allowed = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif", ".mp4", ".mov", ".webm", ".m4v"}
written = set()
manifest = []

def slugify(text: str) -> str:
    normalized = unicodedata.normalize("NFKD", text)
    ascii_only = normalized.encode("ascii", "ignore").decode("ascii")
    ascii_only = ascii_only.lower()
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_only).strip("-")
    return slug or "media"

for item in sorted(source.iterdir()):
    if not item.is_file():
        continue

    extension = item.suffix.lower()
    if extension not in allowed:
        continue

    digest = hashlib.sha1(item.name.encode("utf-8")).hexdigest()[:10]
    filename = f"{slugify(item.stem)}-{digest}{extension}"
    destination = target / filename
    written.add(filename)
    shutil.copy2(item, destination)
    stats = destination.stat()
    manifest.append(
        {
            "name": filename,
            "src": f"/media/{filename}",
            "type": "video" if extension in {".mp4", ".mov", ".webm", ".m4v"} else "image",
            "sizeBytes": stats.st_size,
            "modifiedAt": datetime.fromtimestamp(stats.st_mtime, tz=timezone.utc).isoformat(),
        }
    )

for existing in target.iterdir():
    if existing.is_file() and existing.name not in written:
        existing.unlink()

manifest_path = target / "manifest.json"
manifest_path.write_text(
    json.dumps(
        {
            "count": len(manifest),
            "generatedAt": datetime.now(tz=timezone.utc).isoformat(),
            "media": manifest,
        },
        indent=2,
    )
    + "\n",
    encoding="utf-8",
)

print(f"Synced {len(written)} files")
PY

echo "Synced media from: $SOURCE_DIR"
echo "Into: $TARGET_DIR"
