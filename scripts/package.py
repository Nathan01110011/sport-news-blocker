"""Create a Chrome Web Store ZIP with manifest.json at its root."""

import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / "manifest.json").read_text())
files = {
    "manifest.json",
    manifest["action"]["default_popup"],
    manifest["options_ui"]["page"],
    manifest["background"]["service_worker"],
    "popup.css",
    "popup.js",
    *manifest["icons"].values(),
    *(script for entry in manifest["content_scripts"] for script in entry["js"]),
}

output = root / "dist" / f"sports-feed-filter-{manifest['version']}.zip"
output.parent.mkdir(exist_ok=True)
with ZipFile(output, "w", ZIP_DEFLATED) as archive:
    for relative in sorted(files):
        source = root / relative
        if not source.is_file():
            raise FileNotFoundError(source)
        archive.write(source, relative)

print(output)
