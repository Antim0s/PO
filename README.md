# System Zgłaszania Usterek Miejskich

Aplikacja wspierająca obsługę zgłoszeń mieszkańców przez dyspozytorów miejskich oraz przedstawicieli służb technicznych (ZDIUM, MPWiK, Tauron, ZZM), wraz z korelacją komunikatów zewnętrznych operatorów mediów.

## Architektura projektu

- `/` — frontend w React + TypeScript + Vite (`src/`), komunikujący się z backendem przez abstrakcję `ApiClient` (`src/api/http/httpApi.ts`).
- `/backend` — backend REST API w Pythonie (FastAPI + SQLAlchemy 2.0 + SQLite).

## Uruchomienie backendu (FastAPI + SQLite)

```bash
cd backend
python -m venv .venv
# Linux / macOS:
source .venv/bin/activate
# Windows (PowerShell):
# .venv\Scripts\Activate.ps1

pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

## Wymagania i uwagi

- Backend wymaga **Pythona 3.11+**.
- Po zmianie modelu danych usuń stary plik `backend/usterki.db` (tabele nie są migrowane).
- Frontend: `npm install`, potem `npm run dev` (przy działającym backendzie).
- Testy backendu: `cd backend && python -m pytest`.
- Logowanie jest mockowe: konto wybiera się na ekranie startowym.
