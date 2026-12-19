"""Scenariusz demonstracyjny (dawniej demoScenario.test.tsx na mocku) na prawdziwym API."""
from test_api import DISPATCHER, PUBLIC, SERVICE, client, status, who  # noqa: F401


def test_demo_scenario(client):
    # 1. Kolejka dyspozytora: NOWE i ZWERYFIKOWANE
    kolejka = client.get(
        "/api/zgloszenia", params={"statusy": ["NOWE", "ZWERYFIKOWANE"]}, headers=DISPATCHER
    ).json()
    assert {z["aktualnyStatus"] for z in kolejka} == {"NOWE", "ZWERYFIKOWANE"}

    # 2. Odrzucenie z komentarzem publicznym
    r = status(client, "ZGL-2026-000006", nowyStatus="ODRZUCONE",
               komentarzPubliczny="Usterka ujęta w harmonogramie przebudowy chodnika.")
    assert r.json()["aktualnyStatus"] == "ODRZUCONE"

    # 3. Duplikat ZGL-2026-000003 -> ZGL-2026-000002 (tylko do odczytu)
    r = status(client, "ZGL-2026-000003", nowyStatus="DUPLIKAT",
               zgloszenieGlowneNumer="ZGL-2026-000002")
    assert r.json()["zgloszenieGlowneNumer"] == "ZGL-2026-000002"
    assert status(client, "ZGL-2026-000003", nowyStatus="ZWERYFIKOWANE").status_code == 403

    # 4. Powiązanie ZGL-2026-000002 z planowanym wyłączeniem wody (RB-13: zamknięcie)
    kandydaci = client.get("/api/zgloszenia/ZGL-2026-000002/komunikaty-w-zasiegu",
                           headers=DISPATCHER).json()
    r = client.post("/api/zgloszenia/ZGL-2026-000002/powiaz-komunikat",
                    json={"idZewnetrzneDostawcy": kandydaci[0]["komunikat"]["idZewnetrzneDostawcy"]},
                    headers=DISPATCHER).json()
    assert r["flagaKolizjiZPlanowanymWylaczeniem"] and r["aktualnyStatus"] == "ODRZUCONE"

    # 5. Delegowanie ZGL-2026-000001 do ZDIUM z notatką wewnętrzną
    r = status(client, "ZGL-2026-000001", nowyStatus="PRZYJETE_DO_REALIZACJI",
               jednostkaSkrot="ZDIUM",
               komentarzPubliczny="Przekazano do pilnej naprawy przez ZDIUM.",
               notatkaWewnetrzna="Poufna uwaga dyspozytora.")
    assert r.status_code == 200, r.text
    publiczne = client.get(f"{PUBLIC}/ZGL-2026-000001", headers=who("jan.kowalski@wroclaw.pl")).json()
    assert "Przekazano do pilnej naprawy przez ZDIUM." in str(publiczne)
    assert "Poufna" not in str(publiczne)

    # 6-7. Przedstawiciel ZDIUM doprowadza zgłoszenie do ROZWIAZANE
    assert status(client, "ZGL-2026-000001", SERVICE, nowyStatus="W_TRAKCIE_NAPRAWY").status_code == 200
    r = status(client, "ZGL-2026-000001", SERVICE, nowyStatus="ROZWIAZANE",
               komentarzPubliczny="Jezdnia została zaasfaltowana i dopuszczona do ruchu.")
    assert r.json()["aktualnyStatus"] == "ROZWIAZANE"
