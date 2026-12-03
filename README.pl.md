# Full Stack — Projekty zespołu

> 🇬🇧 Wersja angielska (główna): [`README.md`](README.md)

Prosta strona dla grupy programistów: wspólne **portfolio projektów**,
automatyczna lista **wydarzeń technologicznych w Londynie**, tablica **Board**
dla społeczności, **skrzynka z narzędziami (Tools)** oraz sekcja
**„Work with us"** dla firm i instytucji.

- **Strona na żywo:** https://full-stack-projects-e4m.pages.dev
- **Logowanie grupowe:** `Full Stack` — hasło jest sekretem trzymanym jako skrót w środowisku serwera i **nie** jest publikowane w tym repozytorium.

---

> ## 🤖 Eksperyment „vibe coding" — zbudowane w 100% przez agenta AI
>
> **Żadnej linijki kodu w tym repozytorium nie napisał człowiek.** Cały kod — HTML,
> CSS, JavaScript, API serverless, testy i dokumentację — napisał i wdrożył
> autonomiczny agent AI:
>
> - **Agent:** teammate OpenBot `CEO` (działa lokalnie na komputerze człowieka)
> - **Model:** `deepseek/deepseek-v4.1-flash` przez OpenRouter
> - **Narzędzia:** harness `pi` (shell, pliki, przeglądarka, wdrożenie)
>
> Człowiek wyznaczył cel, podejmował decyzje o produkcie i treści, dał dostępy
> i sprawdzał wynik. Cała reszta to praca AI.
>
> To repozytorium jest **eksperymentem** w *vibe codingu* — budowaniu oprogramowania
> przez opisywanie intencji zwykłym językiem i pozwoleniu, by kod pisało AI.
> Pełne szczegóły i uczciwy opis błędów, które AI znalazło i naprawiło:
> **[docs/AI-DISCLOSURE.md](docs/AI-DISCLOSURE.md)**.

---

## Spis treści

- [Zrzuty ekranu](#zrzuty-ekranu)
- [Co potrafi](#co-potrafi) — co robi aplikacja
- [Technologie](#technologie)
- [Bezpieczeństwo](#bezpieczeństwo) — jak jest chronione
- [Struktura projektu](#struktura-projektu)
- [Jak uruchomić](#jak-uruchomić) — uruchom i wdróż sam
- [Jak powstało (AI / vibe coding)](#jak-powstało-ai--vibe-coding)
- [Testy](#testy) — 19 testów automatycznych
- [Dokumentacja](#dokumentacja) — architektura, testy, harmonogram i koszt
- [Licencja](#licencja)

---

## Zrzuty ekranu

| Start / Projekty | Wydarzenia (automatyczne) |
|---|---|
| ![Start](screenshots/01-home.png) | ![Wydarzenia](screenshots/02-events.png) |

| Board | Work with us |
|---|---|
| ![Board](screenshots/03-board.png) | ![Work with us](screenshots/04-work-with-us.png) |

| Tools (osobna podstrona) |
|---|
| ![Tools](screenshots/05-tools.png) |

---

## Co potrafi

- **Projects** — wspólna lista projektów. Każdy wpis ma autora, repozytorium
  GitHub, stronę, tagi, datę i opcjonalne zdjęcie podglądowe (zmniejszane w
  przeglądarce).
- **Events (automatycznie)** — nadchodzące wydarzenia w Londynie (AI, startupy,
  tech, kodowanie, IT, cyberbezpieczeństwo, krypto), odświeżane przez
  zaplanowane zadanie.
- **Board** — tablica społeczności: newsy, linki i zdjęcia. Członkowie dodają,
  wszyscy czytają.
- **Tools** — osobna podstrona (otwierana z górnej nawigacji) z przydatnymi
  narzędziami i stronami, z wyszukiwaniem i filtrami kategorii.
- **Work with us** — oferta usług i formularz zapytań; zapytania widzą tylko
  zalogowani członkowie.
- **Logowanie** — jedno hasło grupowe, sprawdzane na serwerze i przechowywane
  wyłącznie jako skrót SHA-256.
- **Wspólne dane** — wszystko leży na serwerze (Cloudflare KV), więc każdy widzi
  to samo, niezależnie od komputera i po odświeżeniu.
- **Stronicowanie** — każda lista pokazuje **6 pozycji na stronę**, jedna pod
  drugą.

## Technologie

- **Front:** czysty HTML, CSS i JavaScript (moduły ES) — bez frameworka i bez
  kroku budowania.
- **Backend:** funkcja Cloudflare **Pages Function** (`/api/*`).
- **Dane:** magazyn Cloudflare **KV**.
- **Hosting:** Cloudflare **Pages**.
- **Testy:** wbudowany runner testów Node.js (`node --test`).

## Bezpieczeństwo

Bezpieczeństwo było **wymogiem od samego początku**, a nie dodatkiem:

- **Logowanie po stronie serwera.** Hasło grupowe nigdy nie trafia do przeglądarki
  ani do osób trzecich; serwer porównuje **skrót SHA-256**.
- **Skrót jest sekretem serwera** (`GROUP_PASS_SHA256`), nigdy w kodzie. Jeśli go
  brak — API **odmawia wszystkiego** (fail closed).
- **Brak danych logowania w repozytorium.** Testy automatyczne przerywają build,
  jeśli hasło, skrót lub prywatna ścieżka trafi do repo.
- **Zapis jest chroniony.** Każde dodanie/edycja/usunięcie wymaga poprawnych danych
  logowania; gość może tylko czytać.
- **Wdrażane są tylko pliki publiczne.** Testy i dokumentacja nie są serwowane
  ze strony.
- **Walidacja i limity danych.** E-mail jest sprawdzany, pola tekstowe mają limity
  długości, a zdjęcia — limit rozmiaru i kompresję w przeglądarce.
- **Zwalidowany kod.** W3C HTML (0 komunikatów) i CSS (0 błędów).
- **HTTPS wszędzie**, a sekrety trzymane są w sejfie poza kodem.

## Struktura projektu

```
.
├── index.html                     układ strony
├── assets/
│   ├── style.css                  wygląd i responsywność
│   ├── app.js                     dane, UI, logowanie, stronicowanie, router Tools
│   ├── icon.png                   logo (zdjęcie)
│   ├── favicon.png                ikona strony
│   └── apple-touch-icon.png
├── functions/api/[[path]].js      Cloudflare Pages Function (API)
├── data/projects.json             pusty zasiew (używany tylko bez backendu)
├── tools/
│   ├── push_events.mjs            wrzuca wydarzenia londyńskie do KV
│   └── events.json
├── tests/
│   ├── api.test.mjs               19 testów API i struktury
│   └── static.test.mjs
├── docs/
│   ├── ARCHITECTURE.md            architektura
│   ├── TESTING.md                 testy
│   └── AI-DISCLOSURE.md           o budowaniu przez AI
├── screenshots/                   zrzuty użyte w README
├── .github/workflows/ci.yml       testy przy każdym push / PR
├── CHANGELOG.md
└── LICENSE
```

## Jak uruchomić

Wymaga **Node.js 20+**. Nie trzeba nic instalować.

```bash
# Testy
npm test

# Podgląd lokalnie (środowisko Cloudflare Pages, Wrangler)
npm start

# Wdrożenie na Cloudflare Pages
npm run deploy
```

Magazyn KV jest podpięty do projektu Pages jako `PROJECTS_KV`.

## Jak powstało (AI / vibe coding)

Cały projekt to **eksperyment z AI**: autonomiczny agent napisał go i wdrożył na
podstawie poleceń zwykłym językiem. Szczegóły (model, narzędzia, podział pracy
człowiek/AI) są w pliku [AI disclosure](docs/AI-DISCLOSURE.md).

## Testy

```bash
npm test
```

19 testów sprawdza API (logowanie, tworzenie/edycja/usuwanie, walidację,
przypadki brzegowe) oraz strukturę strony (sekcje, pliki, układ jednokolumnowy,
stronicowanie). CI uruchamia je przy każdym push. Szczegóły:
[`docs/TESTING.md`](docs/TESTING.md).

## Dokumentacja

- [Architektura](docs/ARCHITECTURE.md)
- [Testy](docs/TESTING.md)
- [O AI (jaki model, jak użyty)](docs/AI-DISCLOSURE.md)
- [Harmonogram prac (ile czasu i na co)](docs/TIMELINE.pl.md)
- [Historia zmian](CHANGELOG.md)
- [English README](README.md)

## Licencja

[MIT](LICENSE) © 2026 Full Stack team
