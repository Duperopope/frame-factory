"""Build the static demo from an explicit list. Never deploy the repository root."""
import base64
import hashlib
import io
import json
from pathlib import Path
import shutil
import tarfile
import tempfile
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "dist"
MODULES = ("translations", "api", "ui", "optimization", "main", "guide")
LANGUAGES = "de en es fr it ko pl pt ru uk zh".split()


def copy_package(stage, package, integrity, resources):
    """Read only the existing CSS, fonts and licenses from pinned npm archives."""
    with urlopen("https://registry.npmjs.org/" + package, timeout=60) as response:
        payload = response.read(16 * 1024 * 1024)
    if hashlib.sha512(payload).digest() != base64.b64decode(integrity):
        raise ValueError(f"Package verification failed for {package}")
    with tarfile.open(fileobj=io.BytesIO(payload), mode="r:gz") as archive:
        for name, destination in resources.items():
            entry = archive.getmember("package/" + name)
            if not entry.isfile():
                raise ValueError(f"Missing regular file {name}")
            target = stage / "vendor" / destination
            target.parent.mkdir(exist_ok=True, parents=True)
            target.write_bytes(archive.extractfile(entry).read())


def build(stage):
    copy_package(stage, "tailwindcss/-/tailwindcss-2.2.19.tgz",
                 "6Ui7JSVtXadtTUo2NtkBBacobzWiQYVjYW0ZnKaP9S1ZCKQ0w7KVNz+YSDI/j7O7KCMHbOkz94ZMQhbT9pOqjw==",
                 {"dist/tailwind.min.css": "css/tailwind.min.css", "LICENSE": "LICENSE-tailwind.txt"})
    fonts = {f"webfonts/fa-{name}.{ext}": f"webfonts/fa-{name}.{ext}"
             for name in ("solid-900", "regular-400", "brands-400", "v4compatibility")
             for ext in ("woff2", "ttf")}
    copy_package(stage, "@fortawesome/fontawesome-free/-/fontawesome-free-6.4.0.tgz",
                 "0NyytTlPJwB/BF5LtRV8rrABDbe3TdTXqNB3PdZ+UUUZAEIrdOJdmABqKjt4AXwIoJNaRVVZEXxpNrqvE1GAYQ==",
                 {"css/all.min.css": "css/all.min.css", "LICENSE.txt": "LICENSE-fontawesome.txt", **fonts})

    files = ["LICENSE", "index.html", "css/main.css", "assets/manrope.woff2", "assets/manrope-OFL.txt"]
    files += [f"js/{name}.js" for name in MODULES]
    files += [f"locales/{lang}.json" for lang in LANGUAGES]
    for name in files:
        source = ROOT / name
        if not source.is_file() or source.resolve() != source:
            raise ValueError(f"Missing or linked file {name}")
        if name.endswith(".json"):
            json.loads(source.read_text(encoding="utf-8"))
        target = stage / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, target)

if __name__ == "__main__":
    with tempfile.TemporaryDirectory(dir=ROOT) as temp:
        stage = Path(temp) / "dist"
        build(stage)
        if OUT.exists():
            if OUT.resolve() != OUT or not (OUT / "vendor/LICENSE-tailwind.txt").is_file():
                raise FileExistsError("Use a fresh output directory")
            shutil.rmtree(OUT)
        stage.rename(OUT)
        print(f"Static demo ready in {OUT}")
