"""Walidacja i zapis zdjęć (REQ001 AC-04/05): max 3, JPG/PNG, do 5 MB."""
from __future__ import annotations

import base64
import binascii
import uuid

from app.config import settings
from app.exceptions import DomainValidationError

MAX_PHOTOS = 3
MAX_PHOTO_BYTES = 5 * 1024 * 1024
SIGNATURES = {
    "image/jpeg": (b"\xff\xd8\xff", "jpg"),
    "image/png": (b"\x89PNG\r\n\x1a\n", "png"),
}


def _error(message: str) -> DomainValidationError:
    return DomainValidationError(message=message, field_errors={"zdjecia": message})


def decode_photo(data_url: str) -> tuple[bytes, str, str]:
    header, _, payload = data_url.partition(",")
    mime = header.removeprefix("data:").removesuffix(";base64")
    if mime not in SIGNATURES or not header.endswith(";base64"):
        raise _error("Dozwolone są wyłącznie zdjęcia JPG i PNG.")
    try:
        content = base64.b64decode(payload, validate=True)
    except (binascii.Error, ValueError):
        raise _error("Uszkodzone dane zdjęcia.") from None
    if len(content) > MAX_PHOTO_BYTES:
        raise _error("Zdjęcie może mieć maksymalnie 5 MB.")
    signature, extension = SIGNATURES[mime]
    if not content.startswith(signature):
        raise _error("Zawartość pliku nie jest obrazem JPG ani PNG.")
    return content, mime, extension


def decode_photos(data_urls: list[str]) -> list[tuple[bytes, str, str]]:
    if len(data_urls) > MAX_PHOTOS:
        raise _error(f"Można dodać maksymalnie {MAX_PHOTOS} zdjęcia.")
    return [decode_photo(url) for url in data_urls]


def delete_photo(path: str) -> None:
    (settings.uploads_dir / path.rsplit("/", 1)[-1]).unlink(missing_ok=True)


def save_photo(content: bytes, extension: str) -> str:
    """Zapisuje plik i zwraca ścieżkę, pod którą serwuje go API."""
    settings.uploads_dir.mkdir(parents=True, exist_ok=True)
    name = f"{uuid.uuid4().hex}.{extension}"
    (settings.uploads_dir / name).write_bytes(content)
    return f"/api/zdjecia/{name}"
