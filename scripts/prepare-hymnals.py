#!/usr/bin/env python3
"""Prepara partituras fornecidas localmente e inventaria elementos sem publicar."""

import argparse
from collections import Counter
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from xml.etree import ElementTree
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile


def inventory(path):
    counts = Counter()
    stack = []
    for event, node in ElementTree.iterparse(path, events=("start", "end")):
        if event == "start":
            stack.append(node.tag.rsplit("}", 1)[-1])
            counts["/".join(stack)] += 1
        else:
            stack.pop()
            node.clear()
    return dict(sorted(counts.items()))


def digest(path):
    with path.open("rb") as data:
        return hashlib.file_digest(data, "sha256").hexdigest()


def pack_mxl(directory):
    container = """<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="score.musicxml" media-type="application/vnd.recordare.musicxml+xml"/>
  </rootfiles>
</container>
"""
    with ZipFile(directory / "score.mxl", "w", ZIP_DEFLATED) as archive:
        archive.writestr("mimetype", "application/vnd.recordare.musicxml", compress_type=ZIP_STORED)
        archive.writestr("META-INF/container.xml", container)
        archive.write(directory / "score.musicxml", arcname="score.musicxml")


def prepare(sources, output, converter):
    environment = {**os.environ, "QT_QPA_PLATFORM": "offscreen"}
    scores = sorted(path for path in sources.rglob("*.mscx") if path.is_file() and not path.is_symlink())
    if not scores:
        raise ValueError("Nenhum MSCX local foi encontrado.")
    records = []
    for source in scores:
        identifier = re.sub(r"[^a-z0-9]+", "-", source.stem.lower()).strip("-")
        if not identifier:
            raise ValueError(f"Nome de partitura inválido: {source.name}")
        directory = output / "hymns" / identifier
        if directory.exists():
            raise ValueError(f"Identificador duplicado: {identifier}. Use nomes de arquivo distintos.")
        directory.mkdir(parents=True)
        score = directory / "score.musicxml"
        source_elements = inventory(source)
        subprocess.run([converter, "-o", str(score), str(source)], env=environment, check=True, timeout=180)
        result_elements = inventory(score)
        if not any("/measure/note" in key for key in result_elements):
            raise ValueError(f"Exportação sem notas ou pausas: {source.name}")
        pack_mxl(directory)
        mxl = directory / "score.mxl"
        interpretation = directory / "interpretation.json"
        interpretation_data = {
            "schemaVersion": 1,
            "hymnId": identifier,
            "status": "pending",
            "rightsStatus": "pending",
            "source": {
                "format": "MSCX",
                "path": str(source.relative_to(sources)),
                "sha256": digest(source),
                "sizeBytes": source.stat().st_size,
            },
            "audit": {
                "maestroReference": "pending",
                "pageMapping": "pending",
                "voiceMapping": "pending",
                "reason": "Sem autorização e referência do Hinário do Maestro; nenhum evento ou mapeamento foi inferido.",
            },
            "events": [],
        }
        interpretation.write_text(
            json.dumps(interpretation_data, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
        records.append({
            "id": identifier,
            "source": str(source.relative_to(sources)),
            "sourceBytes": source.stat().st_size,
            "sourceSha256": digest(source),
            "musicXmlBytes": score.stat().st_size,
            "musicXmlSha256": digest(score),
            "mxlBytes": mxl.stat().st_size,
            "mxlSha256": digest(mxl),
            "interpretationBytes": interpretation.stat().st_size,
            "interpretationSha256": digest(interpretation),
            "mscxElements": source_elements,
            "musicXmlElements": result_elements,
            "musicalReview": "pending",
            "rightsReview": "pending",
        })
    (output / "inventory.json").write_text(json.dumps({
        "schemaVersion": 1,
        "status": "preparing",
        "count": len(records),
        "scores": records,
    }, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return len(records)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, type=Path, help="Diretório local de MSCX fornecidos para conversão")
    parser.add_argument("--output", required=True, type=Path, help="Novo diretório de preparação privada")
    parser.add_argument("--converter", default="musescore3", help="Executável MuseScore já instalado")
    options = parser.parse_args()
    source = options.source.resolve()
    destination = options.output.resolve()
    converter = shutil.which(options.converter)
    if not source.is_dir():
        parser.error("A origem deve ser um diretório local.")
    if not converter:
        parser.error("Executável do MuseScore não encontrado.")
    if destination.exists() or source == destination or source in destination.parents:
        parser.error("Escolha um diretório de saída novo e separado da origem.")
    try:
        with tempfile.TemporaryDirectory(prefix=".hymnal-preparation-", dir=destination.parent) as scratch:
            stage = Path(scratch) / "output"
            stage.mkdir()
            count = prepare(source, stage, converter)
            stage.rename(destination)
        print(f"{count} arquivos preparados para auditoria musical privada.")
    except (OSError, ValueError, ElementTree.ParseError, subprocess.SubprocessError) as error:
        parser.exit(1, f"Preparação interrompida: {error}\n")


if __name__ == "__main__":
    main()
