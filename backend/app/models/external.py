from __future__ import annotations

from sqlalchemy import Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class ZrodloZewnetrzneModel(Base):
    __tablename__ = "zrodla_zewnetrzne"

    nazwa_dostawcy: Mapped[str] = mapped_column(String(200), primary_key=True)
    adres_endpointu: Mapped[str] = mapped_column(String(500), nullable=False)
    data_ostatniej_udanej_synchronizacji: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
    )
    obslugiwane_medium: Mapped[str] = mapped_column(String(64), nullable=False)
    status_polaczenia: Mapped[str] = mapped_column(String(64), nullable=False)


class KomunikatZewnetrznyModel(Base):
    __tablename__ = "komunikaty_zewnetrzne"

    id_zewnetrzne_dostawcy: Mapped[str] = mapped_column(
        String(128),
        primary_key=True,
    )
    dostawca: Mapped[str] = mapped_column(String(200), nullable=False)
    tytul: Mapped[str] = mapped_column(String(300), nullable=False)
    tresc_komunikatu: Mapped[str] = mapped_column(Text, nullable=False)
    data_rozpoczecia: Mapped[str] = mapped_column(String(64), nullable=False)
    planowana_data_zakonczenia: Mapped[str | None] = mapped_column(
        String(64),
        nullable=True,
    )
    data_pobrania: Mapped[str] = mapped_column(String(64), nullable=False)
    typ_komunikatu: Mapped[str] = mapped_column(String(64), nullable=False)
    rodzaj_mediow: Mapped[str] = mapped_column(String(64), nullable=False)
    szerokosc_geograficzna: Mapped[float] = mapped_column(Float, nullable=False)
    dlugosc_geograficzna: Mapped[float] = mapped_column(Float, nullable=False)
    adres_tekstowy: Mapped[str | None] = mapped_column(String(300), nullable=True)
    promien_metrow: Mapped[int] = mapped_column(Integer, nullable=False)