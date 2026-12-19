"""Konta użytkowników (KontoUzytkownika -> Mieszkaniec / PracownikObslugi) i powiadomienia."""
from __future__ import annotations

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class KontoUzytkownikaModel(Base):
    __tablename__ = "konta_uzytkownikow"

    email: Mapped[str] = mapped_column(String(200), primary_key=True)
    # Logowanie jest na razie mockowe (wybór konta), więc hasło może być puste.
    hash_hasla: Mapped[str | None] = mapped_column(String(200), nullable=True)
    data_rejestracji: Mapped[str] = mapped_column(String(64), nullable=False)
    status_konta: Mapped[str] = mapped_column(
        String(64), nullable=False, default="OCZEKUJACE_NA_AKTYWACJE"
    )
    preferowany_kanal_powiadomien: Mapped[str] = mapped_column(
        String(64), nullable=False, default="WEWNETRZNE_W_APLIKACJI"
    )
    typ: Mapped[str] = mapped_column(String(32), nullable=False)

    __mapper_args__ = {"polymorphic_on": "typ"}


class MieszkaniecModel(KontoUzytkownikaModel):
    __tablename__ = "mieszkancy"

    email: Mapped[str] = mapped_column(
        String(200), ForeignKey("konta_uzytkownikow.email"), primary_key=True
    )
    poziom_weryfikacji: Mapped[str] = mapped_column(
        String(64), nullable=False, default="EMAIL_PODSTAWOWY"
    )

    zgloszenia: Mapped[list["ZgloszenieModel"]] = relationship(  # noqa: F821
        "ZgloszenieModel", back_populates="autor"
    )

    __mapper_args__ = {"polymorphic_identity": "MIESZKANIEC"}


class PracownikObslugiModel(KontoUzytkownikaModel):
    __tablename__ = "pracownicy_obslugi"

    email: Mapped[str] = mapped_column(
        String(200), ForeignKey("konta_uzytkownikow.email"), primary_key=True
    )
    wyswietlana_nazwa: Mapped[str] = mapped_column(String(200), nullable=False)
    funkcja: Mapped[str] = mapped_column(String(64), nullable=False)
    jednostka_macierzysta_skrot: Mapped[str | None] = mapped_column(
        String(32),
        ForeignKey("jednostki_odpowiedzialne.skrot_nazwy"),
        nullable=True,
    )

    jednostka: Mapped["JednostkaOdpowiedzialnaModel | None"] = relationship(  # noqa: F821
        "JednostkaOdpowiedzialnaModel",
        back_populates="pracownicy",
    )

    __mapper_args__ = {"polymorphic_identity": "PRACOWNIK"}


class PowiadomienieModel(Base):
    __tablename__ = "powiadomienia"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tytul: Mapped[str] = mapped_column(String(300), nullable=False)
    tresc: Mapped[str] = mapped_column(Text, nullable=False)
    data_utworzenia: Mapped[str] = mapped_column(String(64), nullable=False)
    czy_przeczytane: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    kanal_wysylki: Mapped[str] = mapped_column(String(64), nullable=False)
    odbiorca_email: Mapped[str] = mapped_column(
        String(200), ForeignKey("konta_uzytkownikow.email"), nullable=False
    )
    zgloszenie_numer: Mapped[str] = mapped_column(
        String(32),
        ForeignKey("zgloszenia.numer_referencyjny", ondelete="CASCADE"),
        nullable=False,
    )
