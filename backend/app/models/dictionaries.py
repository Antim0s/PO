from __future__ import annotations

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class JednostkaOdpowiedzialnaModel(Base):
    __tablename__ = "jednostki_odpowiedzialne"

    skrot_nazwy: Mapped[str] = mapped_column(String(32), primary_key=True)
    nazwa_jednostki: Mapped[str] = mapped_column(String(200), nullable=False)
    email_kontaktowy: Mapped[str] = mapped_column(String(200), nullable=False)
    telefon_alarmowy: Mapped[str] = mapped_column(String(64), nullable=False)
    czy_aktywna: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    pracownicy: Mapped[list[PracownikObslugiModel]] = relationship(
        "PracownikObslugiModel",
        back_populates="jednostka",
    )


class KategoriaUsterkiModel(Base):
    __tablename__ = "kategorie_usterek"

    kod_kategorii: Mapped[str] = mapped_column(String(64), primary_key=True)
    nazwa: Mapped[str] = mapped_column(String(200), nullable=False)
    opis: Mapped[str] = mapped_column(Text, nullable=False)
    punkty_bazowe_priorytetu: Mapped[int] = mapped_column(Integer, nullable=False)
    czy_zagrozenie_bezpieczenstwa: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )
    powiazany_rodzaj_mediow: Mapped[str | None] = mapped_column(
        String(64),
        nullable=True,
    )
    czy_aktywna: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)