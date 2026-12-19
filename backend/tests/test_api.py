import base64
import os
import tempfile

_tmp = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
os.environ["UPLOADS_DIR"] = f"{_tmp}/uploads"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.database import SessionLocal  # noqa: E402
from app.main import app  # noqa: E402
from app.models import PowiadomienieModel  # noqa: E402

PUBLIC = "/api/publiczne/zgloszenia"
BASIC = "jan.kowalski@wroclaw.pl"
VERIFIED = "tomasz.mazur@example.pl"
DISPATCHER = {"X-Actor-Email": "anna.nowak@um.wroc.pl"}
SERVICE = {"X-Actor-Email": "jan.kowalski@zdium.wroc.pl"}
PNG = "data:image/png;base64," + base64.b64encode(b"\x89PNG\r\n\x1a\n0000").decode()


@pytest.fixture()
def client():
    with TestClient(app) as c:
        c.post("/api/demo/reset")
        yield c


def who(email):
    return {"X-Actor-Email": email}


def payload(**kw):
    return {
        "tytul": "Dziura w jezdni",
        "opis": "Duża dziura przy przejściu dla pieszych.",
        "kategoriaKod": "DRG-UBY",
        "szerokoscGeograficzna": 51.11,
        "dlugoscGeograficzna": 17.03,
        **kw,
    }


def create(client, email=BASIC, **kw):
    return client.post(PUBLIC, json=payload(**kw), headers=who(email))


def status(client, numer, headers=DISPATCHER, **body):
    return client.post(f"/api/zgloszenia/{numer}/status", json=body, headers=headers)


def test_new_report_is_persisted_and_not_public(client):
    r = create(client, zdjecia=[PNG])
    assert r.status_code == 201, r.text
    numer = r.json()["numerReferencyjny"]
    full = client.get(f"/api/zgloszenia/{numer}", headers=DISPATCHER).json()
    assert full["aktualnyStatus"] == "NOWE"
    assert full["priorytet"] == "KRYTYCZNY"
    assert full["wagaWiarygodnosci"] == 35 + 1
    assert client.get(full["zdjecia"][0]["sciezkaPliku"]).status_code == 200
    assert numer not in [z["numerReferencyjny"] for z in client.get(PUBLIC).json()]


def test_validation_and_account_status(client):
    assert create(client, opis="za krótki").status_code == 422
    assert create(client, kategoriaKod="ARCH-TEST").status_code == 422
    assert create(client, zdjecia=[PNG] * 4).status_code == 422
    assert create(client, zdjecia=["data:image/png;base64,AAAA"]).status_code == 422
    assert create(client, email="zablokowany@example.pl").status_code == 403
    assert create(client, email="nieaktywny@example.pl").status_code == 403
    assert client.post(PUBLIC, json=payload()).status_code == 403


@pytest.mark.parametrize("email,limit", [(BASIC, 2), ("karolina.wojcik@example.pl", 10)])
def test_daily_limit(client, email, limit):
    # konta demo mogą mieć już zgłoszenia z ostatnich 24 h (seed)
    made = 0
    while create(client, email=email).status_code == 201:
        made += 1
        assert made <= limit
    seeded = limit - made
    assert seeded >= 0
    if email == BASIC:
        assert seeded == 0


def test_public_list_hides_personal_data(client):
    items = client.get(PUBLIC).json()
    assert items
    for z in items:
        assert z["aktualnyStatus"] not in ("NOWE", "ODRZUCONE", "DUPLIKAT")
        assert "autorEmail" not in z and "historiaZmian" not in z


def test_support_rules(client):
    numer = "ZGL-2026-000004"  # autor: agnieszka, ZWERYFIKOWANE
    url = f"{PUBLIC}/{numer}/poparcie"
    before = {z["numerReferencyjny"]: z for z in client.get(PUBLIC).json()}[numer]
    r = client.post(url, headers=who(VERIFIED))
    assert r.status_code == 200, r.text
    assert r.json()["wagaWiarygodnosci"] == before["wagaWiarygodnosci"] + 3
    assert r.json()["czyPoparte"]
    assert client.post(url, headers=who(VERIFIED)).status_code == 403
    assert client.post(url, headers=who("agnieszka.dabrowska@example.pl")).status_code == 403
    assert client.post(url, headers=who("zablokowany@example.pl")).status_code == 403
    assert client.post(f"{PUBLIC}/ZGL-2026-000006/poparcie", headers=who(BASIC)).status_code == 404


def test_full_flow_with_notifications(client):
    numer = create(client).json()["numerReferencyjny"]
    assert status(client, numer, nowyStatus="ZWERYFIKOWANE").status_code == 200
    assert client.post(f"{PUBLIC}/{numer}/poparcie", headers=who(VERIFIED)).status_code == 200
    r = status(client, numer, nowyStatus="PRZYJETE_DO_REALIZACJI", jednostkaSkrot="ZDIUM")
    assert r.status_code == 200, r.text
    assert status(client, numer, SERVICE, nowyStatus="W_TRAKCIE_NAPRAWY").status_code == 200
    short = status(client, numer, SERVICE, nowyStatus="ROZWIAZANE", komentarzPubliczny="ok")
    assert short.status_code == 422
    done = status(
        client, numer, SERVICE,
        nowyStatus="ROZWIAZANE", komentarzPubliczny="Dziura została załatana.",
    )
    assert done.status_code == 200
    with SessionLocal() as db:
        odbiorcy = [p.odbiorca_email for p in db.query(PowiadomienieModel).all()]
    assert odbiorcy.count(BASIC) == 4
    assert odbiorcy.count(VERIFIED) == 3


def test_no_duplicate_cascade(client):
    # 000001 ma już duplikat 000016
    r = status(
        client, "ZGL-2026-000001",
        nowyStatus="DUPLIKAT", zgloszenieGlowneNumer="ZGL-2026-000006",
    )
    assert r.status_code == 422


def test_planned_shutdown_closes_report(client):
    r = create(client, kategoriaKod="WOD-WYC",
               szerokoscGeograficzna=51.1104, dlugoscGeograficzna=17.0330)
    numer = r.json()["numerReferencyjny"]
    kandydaci = client.get(f"/api/zgloszenia/{numer}/komunikaty-w-zasiegu", headers=DISPATCHER).json()
    planned = [k for k in kandydaci if k["komunikat"]["typKomunikatu"] == "PLANOWANE_WYLACZENIE"]
    assert planned, kandydaci
    done = client.post(
        f"/api/zgloszenia/{numer}/powiaz-komunikat",
        json={"idZewnetrzneDostawcy": planned[0]["komunikat"]["idZewnetrzneDostawcy"]},
        headers=DISPATCHER,
    ).json()
    assert done["aktualnyStatus"] == "ODRZUCONE"
    assert done["flagaKolizjiZPlanowanymWylaczeniem"]


def test_similar_reports_within_150m(client):
    numer = create(client, promienMetrow=40).json()["numerReferencyjny"]
    assert client.get(f"/api/zgloszenia/{numer}", headers=DISPATCHER).json()["lokalizacja"]["promienMetrow"] == 40

    def similar(lat, email=VERIFIED, kategoria="DRG-UBY"):
        params = {"kategoriaKod": kategoria, "lat": lat, "lon": 17.03}
        return client.get("/api/publiczne/podobne", params=params, headers=who(email)).json()

    # nowe: podpowiadane (ok. 110 m), ale bez możliwości poparcia
    found = similar(51.111)
    assert [z["numerReferencyjny"] for z in found] == [numer]
    assert not found[0]["mozliwePoparcie"]
    assert similar(51.112) == []  # ok. 220 m
    assert similar(51.111, kategoria="OSW-LAT") == []

    status(client, numer, nowyStatus="ZWERYFIKOWANE")
    assert similar(51.111)[0]["mozliwePoparcie"]
    assert not similar(51.111, email=BASIC)[0]["mozliwePoparcie"]  # autor

    status(client, numer, nowyStatus="ODRZUCONE", komentarzPubliczny="Brak usterki na miejscu.")
    assert similar(51.111) == []


def test_staff_identity_comes_from_database(client):
    fake = {"X-Actor-Email": "ktokolwiek@x.pl", "X-Actor-Role": "DYSPOZYTOR"}
    assert client.get("/api/zgloszenia").status_code == 403
    assert client.get("/api/zgloszenia/ZGL-2026-000001").status_code == 403
    assert status(client, "ZGL-2026-000006", fake, nowyStatus="ZWERYFIKOWANE").status_code == 403
    # nagłówek jednostki jest ignorowany, liczy się jednostka z bazy (RB-04)
    spoof = {**SERVICE, "X-Actor-Role": "DYSPOZYTOR", "X-Actor-Unit": "ZZM"}
    units = {z["przypisanaJednostkaSkrot"] for z in client.get("/api/zgloszenia", headers=spoof).json()}
    assert units == {"ZDIUM"}
    assert status(client, "ZGL-2026-000006", spoof, nowyStatus="ZWERYFIKOWANE").status_code == 403
    # służby nie otwierają karty zgłoszenia innej jednostki
    assert client.get("/api/zgloszenia/ZGL-2026-000013", headers=SERVICE).status_code == 404
    assert client.get("/api/zgloszenia/ZGL-2026-000012", headers=SERVICE).status_code == 200


def test_spam_rejections_block_basic_account(client):
    author = "michal.krawczyk@example.pl"  # EMAIL_PODSTAWOWY, 3 zgłoszenia w seedzie
    numery = ["ZGL-2026-000003", "ZGL-2026-000008", "ZGL-2026-000013"]
    assert status(client, numery[0], nowyStatus="ZWERYFIKOWANE", czySpam=True).status_code == 422
    for i, numer in enumerate(numery, start=1):
        r = status(client, numer, nowyStatus="ODRZUCONE", czySpam=True,
                   komentarzPubliczny="Zgłoszenie fałszywe, brak usterki.")
        assert r.status_code == 200, r.text
        assert r.json()["autor"]["licznikOdrzuconychSpam"] == i
        assert r.json()["historiaZmian"][-1]["czyOdrzuconeJakoSpam"]
    autor = client.get(f"/api/zgloszenia/{numery[0]}", headers=DISPATCHER).json()["autor"]
    assert autor["statusKonta"] == "ZABLOKOWANE"
    assert create(client, email=author).status_code == 403


def test_dispatcher_can_override_suggested_priority(client):
    numer = "ZGL-2026-000008"
    before = client.get(f"/api/zgloszenia/{numer}", headers=DISPATCHER).json()
    assert before["priorytet"] == before["sugerowanyPriorytet"]
    r = status(client, numer, nowyStatus="PRZYJETE_DO_REALIZACJI",
               jednostkaSkrot="TAURON-DYS", priorytet="WYSOKI")
    assert r.status_code == 200, r.text
    assert r.json()["priorytet"] == "WYSOKI"
    assert "Zmiana priorytetu" in r.json()["historiaZmian"][-1]["notatkaWewnetrzna"]
    service = {"X-Actor-Email": "piotr.kaminski@tauron-dystrybucja.pl"}
    r = status(client, numer, service, nowyStatus="W_TRAKCIE_NAPRAWY", priorytet="NISKI")
    assert r.status_code == 422


def test_link_requires_matching_media(client):
    # 000004: wodociągi; w zasięgu nie ma komunikatu energetycznego
    kandydaci = client.get("/api/zgloszenia/ZGL-2026-000007/komunikaty-w-zasiegu",
                           headers=DISPATCHER).json()
    assert kandydaci and all(k["zgodnyRodzajMediow"] for k in kandydaci)
    r = client.post("/api/zgloszenia/ZGL-2026-000007/powiaz-komunikat",
                    json={"idZewnetrzneDostawcy": "WMK-2026-041"}, headers=DISPATCHER)
    assert r.status_code == 422
    service = client.post("/api/zgloszenia/ZGL-2026-000007/powiaz-komunikat",
                          json={"idZewnetrzneDostawcy": kandydaci[0]["komunikat"]["idZewnetrzneDostawcy"]},
                          headers=SERVICE)
    assert service.status_code == 403


def test_public_details_hide_internal_notes(client):
    d = client.get(f"{PUBLIC}/ZGL-2026-000004", headers=who(BASIC)).json()
    assert [h["status"] for h in d["historiaZmian"]] == ["NOWE", "ZWERYFIKOWANE"]
    assert all("notatkaWewnetrzna" not in h and "operatorZmianyEmail" not in h for h in d["historiaZmian"])
    assert "autorEmail" not in d
    assert client.get(f"{PUBLIC}/ZGL-2026-000006").status_code == 404  # NOWE


def test_seed_respects_business_rules(client):
    publiczne = {"ZWERYFIKOWANE", "PRZYJETE_DO_REALIZACJI", "W_TRAKCIE_NAPRAWY", "ROZWIAZANE"}
    for z in client.get("/api/zgloszenia", headers=DISPATCHER).json():
        if z["poparcia"]:
            assert z["aktualnyStatus"] in publiczne, z["numerReferencyjny"]
        assert all(h["operatorZmianyEmail"] for h in z["historiaZmian"][1:])


def test_account_status_is_fresh_after_spam_block(client):
    """RB-03 / REQ001 AC-06: po 3. odrzuceniu za spam konto jest od razu widziane
    jako ZABLOKOWANE (front nie może polegać na statusie zapamiętanym przy logowaniu)."""
    author = "michal.krawczyk@example.pl"
    me = client.get("/api/mieszkancy/me", headers=who(author))
    assert me.status_code == 200 and me.json()["statusKonta"] == "AKTYWNE"
    for numer in ["ZGL-2026-000003", "ZGL-2026-000008", "ZGL-2026-000013"]:
        r = status(client, numer, nowyStatus="ODRZUCONE", czySpam=True,
                   komentarzPubliczny="Zgłoszenie fałszywe, brak usterki.")
        assert r.status_code == 200, r.text
    me = client.get("/api/mieszkancy/me", headers=who(author)).json()
    assert me["statusKonta"] == "ZABLOKOWANE"
    # zablokowany nadal przegląda, ale nie popiera (REQ007 AC-03)
    publiczne = client.get(PUBLIC, headers=who(author))
    assert publiczne.status_code == 200
    cudze = next(z for z in publiczne.json() if not z["czyMoje"])
    r = client.post(f"{PUBLIC}/{cudze['numerReferencyjny']}/poparcie", headers=who(author))
    assert r.status_code == 403
    assert client.get("/api/mieszkancy/me").status_code == 403


def test_public_list_filters_by_category_and_map_area(client):
    """Piny kategoriaFiltra i obszarMapy z diagramu „Przeglądanie publicznych zgłoszeń”."""
    wszystkie = client.get(PUBLIC, headers=who(BASIC)).json()
    assert wszystkie
    assert {z["aktualnyStatus"] for z in wszystkie} <= {
        "ZWERYFIKOWANE", "PRZYJETE_DO_REALIZACJI", "W_TRAKCIE_NAPRAWY", "ROZWIAZANE"}
    kod = wszystkie[0]["kategoria"]["kodKategorii"]
    po_kategorii = client.get(PUBLIC, params={"kategoriaKod": kod}, headers=who(BASIC)).json()
    assert po_kategorii and all(z["kategoria"]["kodKategorii"] == kod for z in po_kategorii)

    z0 = wszystkie[0]["lokalizacja"]
    lat, lon = z0["szerokoscGeograficzna"], z0["dlugoscGeograficzna"]
    obszar = {"minLat": lat - 0.0001, "maxLat": lat + 0.0001,
              "minLon": lon - 0.0001, "maxLon": lon + 0.0001}
    w_obszarze = client.get(PUBLIC, params=obszar, headers=who(BASIC)).json()
    assert wszystkie[0]["numerReferencyjny"] in {z["numerReferencyjny"] for z in w_obszarze}
    assert all(abs(z["lokalizacja"]["szerokoscGeograficzna"] - lat) <= 0.0001 for z in w_obszarze)
    daleko = {"minLat": 0, "maxLat": 1, "minLon": 0, "maxLon": 1}
    assert client.get(PUBLIC, params=daleko, headers=who(BASIC)).json() == []
    assert client.get(PUBLIC, params={"minLat": 1}, headers=who(BASIC)).status_code == 422


def test_title_is_required_but_has_no_minimum_length(client):
    """REQ001 AC-01: tytuł jest obowiązkowy, wymaganie nie narzuca minimalnej długości."""
    assert create(client, tytul="   ").json()["fieldErrors"]["tytul"]
    assert create(client, tytul="Dół").status_code == 201
