"""Powiadomienia o zmianie statusu / komentarzu publicznym (REQ003, RB-06)."""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.accounts import KontoUzytkownikaModel, PowiadomienieModel
from app.models.reports import ZgloszenieModel


def notify_report_change(
    db: Session,
    zgloszenie: ZgloszenieModel,
    poprzedni_status: str,
    nowy_status: str,
    komentarz_publiczny: str | None,
    data: str,
) -> None:
    if poprzedni_status == nowy_status and not komentarz_publiczny:
        return

    # autor i popierający, także z duplikatów podpiętych pod to zgłoszenie
    odbiorcy: dict[str, None] = {}
    for z in [zgloszenie, *zgloszenie.duplikaty]:
        odbiorcy[z.autor_email] = None
        for poparcie in z.poparcia:
            odbiorcy[poparcie.mieszkaniec_email] = None

    tresc = (
        f"Zgłoszenie {zgloszenie.numer_referencyjny}: status "
        f"{poprzedni_status} -> {nowy_status}."
    )
    if komentarz_publiczny:
        tresc += f" Komentarz: {komentarz_publiczny}"

    for email in odbiorcy:
        konto = db.get(KontoUzytkownikaModel, email)
        if konto is None:
            continue
        db.add(
            PowiadomienieModel(
                tytul=f"Aktualizacja zgłoszenia {zgloszenie.numer_referencyjny}",
                tresc=tresc,
                data_utworzenia=data,
                kanal_wysylki=konto.preferowany_kanal_powiadomien,
                odbiorca_email=email,
                zgloszenie_numer=zgloszenie.numer_referencyjny,
            )
        )
