from __future__ import annotations

from sqlalchemy import (
    Boolean,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.accounts import MieszkaniecModel
from app.models.dictionaries import (
    JednostkaOdpowiedzialnaModel,
    KategoriaUsterkiModel,
)
from app.models.external import KomunikatZewnetrznyModel


class ZgloszenieModel(Base):
    __tablename__ = "zgloszenia"

    numer_referencyjny: Mapped[str] = mapped_column(String(32), primary_key=True)
    tytul: Mapped[str] = mapped_column(String(300), nullable=False)
    opis: Mapped[str] = mapped_column(Text, nullable=False)
    data_utworzenia: Mapped[str] = mapped_column(String(64), nullable=False)
    priorytet: Mapped[str] = mapped_column(String(32), nullable=False)
    flaga_kolizji_z_planowanym_wylaczeniem: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    autor_email: Mapped[str] = mapped_column(
        String(200),
        ForeignKey("mieszkancy.email"),
        nullable=False,
    )
    kategoria_kod: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("kategorie_usterek.kod_kategorii"),
        nullable=False,
    )

    szerokosc_geograficzna: Mapped[float] = mapped_column(Float, nullable=False)
    dlugosc_geograficzna: Mapped[float] = mapped_column(Float, nullable=False)
    adres_tekstowy: Mapped[str | None] = mapped_column(String(300), nullable=True)
    promien_metrow: Mapped[int | None] = mapped_column(Integer, nullable=True)

    przypisana_jednostka_skrot: Mapped[str | None] = mapped_column(
        String(32),
        ForeignKey("jednostki_odpowiedzialne.skrot_nazwy"),
        nullable=True,
    )
    zgloszenie_glowne_numer: Mapped[str | None] = mapped_column(
        String(32),
        ForeignKey("zgloszenia.numer_referencyjny"),
        nullable=True,
    )
    powiazany_komunikat_id: Mapped[str | None] = mapped_column(
        String(128),
        ForeignKey("komunikaty_zewnetrzne.id_zewnetrzne_dostawcy"),
        nullable=True,
    )

    autor: Mapped[MieszkaniecModel] = relationship(
        "MieszkaniecModel", back_populates="zgloszenia"
    )
    kategoria: Mapped[KategoriaUsterkiModel] = relationship("KategoriaUsterkiModel")
    przypisana_jednostka: Mapped[JednostkaOdpowiedzialnaModel | None] = relationship(
        "JednostkaOdpowiedzialnaModel"
    )
    powiazany_komunikat: Mapped[KomunikatZewnetrznyModel | None] = relationship(
        "KomunikatZewnetrznyModel"
    )

    zgloszenie_glowne: Mapped[ZgloszenieModel | None] = relationship(
        "ZgloszenieModel",
        remote_side="ZgloszenieModel.numer_referencyjny",
        back_populates="duplikaty",
        foreign_keys=[zgloszenie_glowne_numer],
    )
    duplikaty: Mapped[list[ZgloszenieModel]] = relationship(
        "ZgloszenieModel",
        back_populates="zgloszenie_glowne",
        foreign_keys=[zgloszenie_glowne_numer],
    )

    zdjecia: Mapped[list[ZdjecieZgloszeniaModel]] = relationship(
        "ZdjecieZgloszeniaModel",
        back_populates="zgloszenie",
        cascade="all, delete-orphan",
        order_by="ZdjecieZgloszeniaModel.id",
    )
    poparcia: Mapped[list[PoparcieZgloszeniaModel]] = relationship(
        "PoparcieZgloszeniaModel",
        back_populates="zgloszenie",
        cascade="all, delete-orphan",
        order_by="PoparcieZgloszeniaModel.id",
    )
    historia_zmian: Mapped[list[WpisHistoriiStatusuModel]] = relationship(
        "WpisHistoriiStatusuModel",
        back_populates="zgloszenie",
        cascade="all, delete-orphan",
        order_by="WpisHistoriiStatusuModel.id",
    )


class ZdjecieZgloszeniaModel(Base):
    __tablename__ = "zdjecia_zgloszen"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    zgloszenie_numer: Mapped[str] = mapped_column(
        String(32),
        ForeignKey("zgloszenia.numer_referencyjny", ondelete="CASCADE"),
        nullable=False,
    )
    sciezka_pliku: Mapped[str] = mapped_column(String(500), nullable=False)
    rozmiar_bajty: Mapped[int] = mapped_column(Integer, nullable=False)
    format_pliku: Mapped[str] = mapped_column(String(64), nullable=False)
    data_dodania: Mapped[str] = mapped_column(String(64), nullable=False)
    opis_alternatywny: Mapped[str | None] = mapped_column(String(300), nullable=True)

    zgloszenie: Mapped[ZgloszenieModel] = relationship(
        "ZgloszenieModel",
        back_populates="zdjecia",
    )


class PoparcieZgloszeniaModel(Base):
    __tablename__ = "poparcia_zgloszen"
    __table_args__ = (UniqueConstraint("zgloszenie_numer", "mieszkaniec_email"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    zgloszenie_numer: Mapped[str] = mapped_column(
        String(32),
        ForeignKey("zgloszenia.numer_referencyjny", ondelete="CASCADE"),
        nullable=False,
    )
    mieszkaniec_email: Mapped[str] = mapped_column(
        String(200),
        ForeignKey("mieszkancy.email"),
        nullable=False,
    )
    data_poparcia: Mapped[str] = mapped_column(String(64), nullable=False)
    waga_glosu: Mapped[int] = mapped_column(Integer, nullable=False)
    komentarz_potwierdzajacy: Mapped[str | None] = mapped_column(Text, nullable=True)

    zgloszenie: Mapped[ZgloszenieModel] = relationship(
        "ZgloszenieModel",
        back_populates="poparcia",
    )
    mieszkaniec: Mapped[MieszkaniecModel] = relationship("MieszkaniecModel")


class WpisHistoriiStatusuModel(Base):
    __tablename__ = "wpisy_historii_statusow"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    zgloszenie_numer: Mapped[str] = mapped_column(
        String(32),
        ForeignKey("zgloszenia.numer_referencyjny", ondelete="CASCADE"),
        nullable=False,
    )
    data_zmiany: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[str] = mapped_column(String(64), nullable=False)
    komentarz_publiczny: Mapped[str | None] = mapped_column(Text, nullable=True)
    notatka_wewnetrzna: Mapped[str | None] = mapped_column(Text, nullable=True)
    operator_zmiany_email: Mapped[str | None] = mapped_column(
        String(200),
        ForeignKey("pracownicy_obslugi.email"),
        nullable=True,
    )
    # REQ004 AC-03: odrzucenie oznaczone jako spam (podstawa /licznikOdrzuconychSpam)
    czy_odrzucone_jako_spam: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False
    )

    zgloszenie: Mapped[ZgloszenieModel] = relationship(
        "ZgloszenieModel",
        back_populates="historia_zmian",
    )