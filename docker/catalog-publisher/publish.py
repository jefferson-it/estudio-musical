#!/usr/bin/env python3
"""Build an immutable, provider-neutral static hymn catalog."""
from __future__ import annotations

import hashlib
import json
import mimetypes
import os
import re
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath
from typing import NoReturn

ID_PATTERN = re.compile(r"^[a-z0-9][a-z0-9-]{0,79}$")
VERSION_PATTERN = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$")
SOURCE = Path(os.environ.get("CATALOG_SOURCE_DIR", "/catalog-source")).resolve()
OUTPUT = Path(os.environ.get("CATALOG_OUTPUT_DIR", "/catalog-output")).resolve()
VERSION = os.environ.get("CATALOG_VERSION", "").strip()


def fail(message: str) -> NoReturn:
    print(f"ERRO: {message}", file=sys.stderr)
    raise SystemExit(1)


def describe(path: Path, relative: str) -> dict:
    if path.is_symlink() or not path.is_file():
        fail(f"Asset não é arquivo regular: {relative}")
    digest, size = hashlib.sha256(), 0
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            size += len(chunk)
            digest.update(chunk)
    if size == 0:
        fail(f"Asset vazio: {relative}")
    media = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    if path.suffix == ".mxl":
        media = "application/vnd.recordare.musicxml"
    elif path.suffix == ".musicxml":
        media = "application/vnd.recordare.musicxml+xml"
    return {"path": relative, "sizeBytes": size, "sha256": digest.hexdigest(), "mediaType": media}


def safe_source_file(folder: Path, relative: object, label: str) -> tuple[Path, str]:
    if not isinstance(relative, str) or not relative or "\\" in relative:
        fail(f"{label}: caminho de asset inválido.")
    pure = PurePosixPath(relative)
    if pure.is_absolute() or any(part in ("", ".", "..") or part.endswith(".part") for part in relative.split("/")):
        fail(f"{label}: caminho de asset inválido: {relative}")
    current = folder
    for part in pure.parts:
        current = current / part
        if current.is_symlink():
            fail(f"{label}: caminho não pode atravessar symlink: {relative}")
    if not current.is_file():
        fail(f"{label}: asset ausente: {relative}")
    return current, pure.as_posix()


def collect_hymns() -> tuple[list[dict], list[tuple[Path, str]]]:
    source_root = SOURCE / "hymns"
    if source_root.is_symlink():
        fail("hymns/ precisa ser um diretório regular.")
    if not source_root.is_dir():
        fail(f"Diretório de origem ausente: {source_root}")
    hymns, assets = [], []
    for folder in sorted(source_root.iterdir()):
        if folder.name.startswith("."):
            continue
        if folder.is_symlink() or not folder.is_dir():
            fail(f"Entrada inesperada em hymns/: {folder.name}")
        hymn_id = folder.name
        if not ID_PATTERN.fullmatch(hymn_id):
            fail(f"ID de hino inválido: {hymn_id}")
        score, musicxml, interpretation = folder / "score.mxl", folder / "score.musicxml", folder / "interpretation.json"
        if (not score.is_file() or not musicxml.is_file() or not interpretation.is_file()
                or score.is_symlink() or musicxml.is_symlink() or interpretation.is_symlink()):
            fail(f"{hymn_id}: exige score.musicxml, score.mxl e interpretation.json.")
        try:
            data = json.loads(interpretation.read_text(encoding="utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as error:
            fail(f"{hymn_id}: interpretation.json inválido: {error}")
        if not isinstance(data, dict) or data.get("schemaVersion") != 1 or data.get("hymnId") != hymn_id or not isinstance(data.get("events"), list):
            fail(f"{hymn_id}: interpretation.json exige schemaVersion=1, hymnId correspondente e events[].")
        prefix = f"versions/{VERSION}/hymns/{hymn_id}/"
        score_asset = describe(score, prefix + "score.mxl")
        musicxml_asset = describe(musicxml, prefix + "score.musicxml")
        interpretation_asset = describe(interpretation, prefix + "interpretation.json")
        entry = {"id": hymn_id, "title": str(data.get("title") or hymn_id), "score": score_asset,
                 "musicxml": musicxml_asset, "interpretation": interpretation_asset}
        number = data.get("number")
        if type(number) is int and 0 < number <= 9_007_199_254_740_991:
            entry["number"] = number
        hymnal_id = data.get("hymnalId")
        if isinstance(hymnal_id, str) and ID_PATTERN.fullmatch(hymnal_id):
            entry["hymnalId"] = hymnal_id
        kind = data.get("kind", "hymn")
        if kind not in ("hymn", "chorus"):
            fail(f"{hymn_id}: kind deve ser hymn ou chorus.")
        entry["kind"] = kind
        tonality = data.get("tonality")
        if isinstance(tonality, str) and tonality.strip():
            entry["tonality"] = tonality.strip()
        rights_status = data.get("rightsStatus")
        if isinstance(rights_status, str) and rights_status.strip():
            entry["rightsStatus"] = rights_status.strip()
        assets.extend([(score, prefix + "score.mxl"), (musicxml, prefix + "score.musicxml"),
                       (interpretation, prefix + "interpretation.json")])
        pdf = folder / "score.pdf"
        if pdf.exists():
            entry["pdf"] = describe(pdf, prefix + "score.pdf")
            assets.append((pdf, prefix + "score.pdf"))
        hymns.append(entry)
    hymns.sort(key=lambda item: (
        item.get("kind") == "chorus",
        item.get("number", sys.maxsize),
        item["id"],
    ))
    return hymns, assets


def collect_timbres() -> tuple[list[dict], list[tuple[Path, str]]]:
    source_root = SOURCE / "timbres"
    if not source_root.exists():
        return [], []
    if source_root.is_symlink() or not source_root.is_dir():
        fail("timbres/ precisa ser um diretório regular.")
    timbres, assets = [], []
    for folder in sorted(source_root.iterdir()):
        if folder.name.startswith("."):
            continue
        if folder.is_symlink() or not folder.is_dir():
            fail(f"Entrada inesperada em timbres/: {folder.name}")
        timbre_id = folder.name
        if not ID_PATTERN.fullmatch(timbre_id):
            fail(f"ID de timbre inválido: {timbre_id}")
        descriptor, _ = safe_source_file(folder, "timbre.json", timbre_id)
        try:
            data = json.loads(descriptor.read_text(encoding="utf-8"))
        except FileNotFoundError:
            fail(f"{timbre_id}: timbre.json ausente.")
        except (UnicodeDecodeError, json.JSONDecodeError) as error:
            fail(f"{timbre_id}: timbre.json inválido: {error}")
        if not isinstance(data, dict) or data.get("schemaVersion") != 1 or data.get("id") != timbre_id or not isinstance(data.get("title"), str) or not data["title"].strip() or not isinstance(data.get("assets"), list) or not data["assets"]:
            fail(f"{timbre_id}: timbre.json exige schemaVersion=1, id, title e assets[] não vazio.")
        entries, seen = [], set()
        for raw in data["assets"]:
            if not isinstance(raw, dict):
                fail(f"{timbre_id}: descriptor de asset inválido.")
            source_file, relative = safe_source_file(folder, raw.get("file"), timbre_id)
            if relative == "timbre.json" or relative in seen:
                fail(f"{timbre_id}: arquivo de asset duplicado ou reservado: {relative}")
            seen.add(relative)
            asset_path = f"versions/{VERSION}/timbres/{timbre_id}/{relative}"
            entry = describe(source_file, asset_path)
            entries.append(entry)
            assets.append((source_file, asset_path))
        timbre = {"id": timbre_id, "title": data["title"].strip(), "assets": entries}
        program = data.get("program")
        category = data.get("category")
        source_license = data.get("sourceLicense")
        if type(program) is int and 1 <= program <= 200:
            timbre["program"] = program
        if isinstance(category, str) and category.strip():
            timbre["category"] = category.strip()
        if isinstance(source_license, str) and source_license.strip():
            timbre["sourceLicense"] = source_license.strip()
        timbres.append(timbre)
    return timbres, assets


def collect_books() -> tuple[list[dict], list[tuple[Path, str]]]:
    source_root = SOURCE / "books"
    if not source_root.exists():
        return [], []
    if source_root.is_symlink() or not source_root.is_dir():
        fail("books/ precisa ser um diretório regular.")
    books, assets = [], []
    for folder in sorted(source_root.iterdir()):
        if folder.name.startswith("."):
            continue
        book_id = folder.name
        if folder.is_symlink() or not folder.is_dir() or not ID_PATTERN.fullmatch(book_id):
            fail(f"Entrada inválida em books/: {book_id}")
        descriptor, _ = safe_source_file(folder, "book.json", book_id)
        try:
            data = json.loads(descriptor.read_text(encoding="utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as error:
            fail(f"{book_id}: book.json inválido: {error}")
        if (
            not isinstance(data, dict)
            or data.get("schemaVersion") != 1
            or data.get("id") != book_id
            or not isinstance(data.get("title"), str)
            or not data["title"].strip()
        ):
            fail(f"{book_id}: book.json exige schemaVersion=1, id correspondente e title.")
        pdf, _ = safe_source_file(folder, "book.pdf", book_id)
        relative = f"versions/{VERSION}/books/{book_id}/book.pdf"
        book = {"id": book_id, "title": data["title"].strip(), "pdf": describe(pdf, relative)}
        page_count = data.get("pageCount")
        if type(page_count) is int and page_count > 0:
            book["pageCount"] = page_count
        role = data.get("role")
        if isinstance(role, str) and role.strip():
            book["role"] = role.strip()
        tonality = data.get("tonality")
        if isinstance(tonality, str) and tonality.strip():
            book["tonality"] = tonality.strip()
        rights_status = data.get("rightsStatus")
        if isinstance(rights_status, str) and rights_status.strip():
            book["rightsStatus"] = rights_status.strip()
        books.append(book)
        assets.append((pdf, relative))
    return books, assets


def collect_hymnals(hymns: list[dict], books: list[dict]) -> list[dict]:
    source_root = SOURCE / "hymnals"
    if not source_root.exists():
        return []
    if source_root.is_symlink() or not source_root.is_dir():
        fail("hymnals/ precisa ser um diretório regular.")
    hymn_by_id = {item["id"]: item for item in hymns}
    book_ids = {item["id"] for item in books}
    editions = []
    seen = set()
    for folder in sorted(source_root.iterdir()):
        if folder.name.startswith("."):
            continue
        if folder.is_symlink() or not folder.is_dir() or not ID_PATTERN.fullmatch(folder.name):
            fail(f"Entrada inválida em hymnals/: {folder.name}")
        descriptor, _ = safe_source_file(folder, "hymnal.json", folder.name)
        try:
            data = json.loads(descriptor.read_text(encoding="utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as error:
            fail(f"{folder.name}: hymnal.json inválido: {error}")
        if (
            not isinstance(data, dict)
            or data.get("schemaVersion") != 1
            or data.get("id") != folder.name
            or not isinstance(data.get("title"), str)
            or not data["title"].strip()
            or not isinstance(data.get("tonality"), str)
            or not data["tonality"].strip()
            or not isinstance(data.get("bookId"), str)
            or data["bookId"] not in book_ids
        ):
            fail(f"{folder.name}: hymnal.json exige schemaVersion=1, id, title, tonality e bookId válido.")
        item_ids = data.get("itemIds")
        if not isinstance(item_ids, list) or not item_ids or len(set(item_ids)) != len(item_ids):
            fail(f"{folder.name}: itemIds deve ser lista não vazia sem duplicatas.")
        items = []
        for item_id in item_ids:
            item = hymn_by_id.get(item_id)
            if not item or item.get("hymnalId") != folder.name:
                fail(f"{folder.name}: peça ausente ou sem hymnalId correspondente: {item_id}")
            items.append(item)
        entry = {
            "id": folder.name,
            "title": data["title"].strip(),
            "tonality": data["tonality"].strip(),
            "bookId": data["bookId"],
            "itemIds": item_ids,
            "hymnCount": sum(item.get("kind") == "hymn" for item in items),
            "chorusCount": sum(item.get("kind") == "chorus" for item in items),
        }
        rights_status = data.get("rightsStatus")
        if isinstance(rights_status, str) and rights_status.strip():
            entry["rightsStatus"] = rights_status.strip()
        description = data.get("description")
        if isinstance(description, str) and description.strip():
            entry["description"] = description.strip()
        editions.append(entry)
    return editions


def build() -> list[tuple[Path, str]]:
    if not VERSION_PATTERN.fullmatch(VERSION):
        fail("Defina CATALOG_VERSION válido no .env.")
    if OUTPUT in (Path("/"), SOURCE) or SOURCE in OUTPUT.parents:
        fail("CATALOG_OUTPUT_DIR inseguro ou dentro da origem.")
    hymns, hymn_assets = collect_hymns()
    timbres, timbre_assets = collect_timbres()
    books, book_assets = collect_books()
    hymnals = collect_hymnals(hymns, books)
    assets = hymn_assets + timbre_assets + book_assets
    manifest = {
        "schemaVersion": 1,
        "version": VERSION,
        "generatedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "status": "available" if assets else "preparing",
        "distributionScope": "loopback-only",
        "hymnals": hymnals,
        "hymns": hymns,
        "timbres": timbres,
        "books": books,
    }
    descriptors = {}
    for entry in hymns:
        descriptors.update((entry[key]["path"], entry[key]) for key in ("score", "musicxml", "interpretation", "pdf") if key in entry)
    for timbre in timbres:
        descriptors.update((asset["path"], asset) for asset in timbre["assets"])
    descriptors.update((book["pdf"]["path"], book["pdf"]) for book in books)

    OUTPUT.mkdir(parents=True, exist_ok=True)
    version_root = OUTPUT / "versions" / VERSION
    staging = OUTPUT / (".staging-" + VERSION)
    if version_root.parent.is_symlink():
        fail("Diretório versions/ não pode ser symlink.")
    if version_root.exists() or version_root.is_symlink():
        fail(f"Versão imutável já existe: {VERSION}. Escolha uma CATALOG_VERSION nova.")
    if staging.exists() or staging.is_symlink():
        fail(f"Área temporária já existe: {staging}. Revise-a manualmente antes de tentar novamente.")
    staging.mkdir(parents=True)
    manifest_temporary = OUTPUT / (".manifest-" + VERSION + ".tmp")
    manifest_content = json.dumps(manifest, ensure_ascii=False, indent=2) + "\n"
    try:
        for source, relative in assets:
            version_prefix = f"versions/{VERSION}/"
            if not relative.startswith(version_prefix):
                fail(f"Caminho de saída inesperado: {relative}")
            destination = staging / relative[len(version_prefix):]
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source, destination)
            if describe(destination, relative) != descriptors[relative]:
                fail(f"Asset mudou durante a geração: {relative}.")
        (staging / "manifest.json").write_text(manifest_content, encoding="utf-8")
        version_root.parent.mkdir(parents=True, exist_ok=True)
        manifest_temporary.write_text(manifest_content, encoding="utf-8")
        staging.rename(version_root)
        manifest_temporary.replace(OUTPUT / "manifest.json")
    finally:
        manifest_temporary.unlink(missing_ok=True)
        if staging.exists():
            shutil.rmtree(staging, ignore_errors=True)

    print(f"Catálogo estático gerado em {OUTPUT}")
    print(f"Versão: {VERSION} | Hinos: {len(hymns)} | Hinários: {len(books)} | Timbres: {len(timbres)} | Assets: {len(assets)}")
    print("Saída: manifest.json + versions/{version}/hymns|books|timbres/...")
    if not assets:
        print("Catálogo em preparação: manifesto sem conteúdo para disponibilizar.")
    if not hymns:
        print("AVISO: saída sem hinos; não há conteúdo musical para disponibilizar.")
    if not timbres:
        print("AVISO: saída sem timbres; não há assets de timbre para disponibilizar.")
    return assets


if __name__ == "__main__":
    if len(sys.argv) > 2 or (len(sys.argv) == 2 and sys.argv[1] != "build"):
        fail("Uso: docker compose -f compose.catalog.yaml run --rm catalog-publisher build")
    build()
