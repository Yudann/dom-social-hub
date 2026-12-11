"""Download pinned portable test runtimes into ignored tmp, without installers."""
import concurrent.futures
import hashlib
import json
import os
from pathlib import Path
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parents[2]
TOOLS = [
    ("postgresql", "https://get.enterprisedb.com/postgresql/postgresql-17.12-4-windows-x64-binaries.zip",
     "a8cc32b7b87f849fe02f53a07a08f5f3fea1941bd607d347f1454e0502806a08"),
    ("postgrest", "https://github.com/PostgREST/postgrest/releases/download/v16.8/postgrest-v16.8-windows-x86-64.zip",
     "e78d098287053bd4cdc81158a96028f45257210a2509e4f47828c22ac648e750"),
]


def prepare(item):
    name, url, expected = item
    directory = ROOT / "tmp/isolated-tools"
    directory.mkdir(parents=True, exist_ok=True)
    archive = directory / (name + ".zip")
    if not archive.exists():
        partial = directory / (name + ".part")
        with urllib.request.urlopen(url, timeout=60) as response, partial.open("wb") as output:
            while block := response.read(1024 * 1024):
                output.write(block)
        partial.rename(archive)
    checksum = hashlib.file_digest(archive.open("rb"), "sha256").hexdigest()
    assert checksum == expected, "Pinned runtime checksum mismatch; refusing execution"
    target = directory / name
    if not target.exists():
        with zipfile.ZipFile(archive) as zipped:
            for entry in zipped.infolist():
                assert (target / entry.filename).resolve().is_relative_to(target.resolve()), "Unsafe archive path"
            zipped.extractall(target)
    return {"runtime": name, "sha256": checksum, "bytes": archive.stat().st_size}


if __name__ == "__main__":
    assert os.name == "nt", "Pinned downloads are Windows runtimes; do not run on another OS"
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        for result in pool.map(prepare, TOOLS):
            print(json.dumps(result), flush=True)
