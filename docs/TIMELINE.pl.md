# Harmonogram prac — co zrobiono i ile to zajęło

> 🇬🇧 Wersja angielska: [`TIMELINE.md`](TIMELINE.md)

Ta strona pokazuje, **jak powstał projekt i na co poszedł czas**. To część
eksperymentu *vibe coding*: człowiek opisał zwykłym językiem, czego chce, a agent
AI wykonał pracę. Czasy są **przybliżone** (strefa UTC) i obejmują dwie sesje.

> Nie ma tu żadnych prywatnych szczegółów — tylko ogólny przebieg pracy.

## Podsumowanie

| | |
|---|---|
| **Sesje** | 2 |
| **Przybliżony czas pracy** | ~4 godziny łącznie |
| **Przybliżony koszt modelu** | ≈ $1,13 USD |
| **Kto napisał** | 100% agent AI (OpenBot `CEO`, model `deepseek/deepseek-v4.1-flash`) |
| **Rola człowieka** | cele, decyzje o produkcie i treści, przegląd, dostęp |

## Sesja 1 — budowa produktu (2026-12-02, ~09:50–12:25)

| Przybliżony czas | Wykonana praca |
|---|---|
| 09:50–09:58 | Utworzenie strony na Cloudflare Pages: logowanie grupowe (sprawdzane na serwerze), lista projektów w KV, dodawanie/edycja/usuwanie. |
| 10:00–10:07 | Dodanie tablicy **Board** — wpisy z tekstem, linkiem i opcjonalnym zdjęciem (zmniejszanym w przeglądarce). |
| 10:07–10:11 | Dodanie **automatycznych wydarzeń londyńskich** i cotygodniowego odświeżania. |
| 10:13–10:15 | Sekcja **„Work with us"** i formularz zapytań (widoczny tylko dla członków). |
| 10:16–10:22 | Wyjaśnienie udostępniania na GitHubie „tylko do odczytu"; dodanie **zdjęcia podglądowego** do projektu. |
| 10:24–10:28 | Poprawki układu: zdjęcie po prawej, potem wypełnienie pustej luki. |
| 10:29–10:35 | **Stronicowanie** (6 na stronę) dla projektów, wydarzeń i tablicy. |
| 10:40–10:48 | Potwierdzenie działania z grupą; pierwszy wpis na Board i krótki pitch. |
| 12:21–12:23 | Poprawka układu: listy jedna **pod drugą**. |

## Sesja 2 — narzędzia, dokumentacja, repo, bezpieczeństwo (2026-12-03, ~09:20–10:20)

| Przybliżony czas | Wykonana praca |
|---|---|
| 09:20–09:24 | Podstrona **Tools** (ukryta w nawigacji), 9 narzędzi na start, układ jeden pod drugim. |
| 09:24–09:28 | Publikacja pierwszego **wpisu na Board**; sprawdzenie stronicowania. |
| 09:28–09:46 | Przygotowanie **repozytorium**: testy automatyczne, dokumentacja, README po angielsku i polsku, zrzuty ekranu, plik CI. |
| 09:46–09:48 | Zrobienie z Twojego zdjęcia **ikony / logo** (znaczek w nagłówku + favicony). |
| 09:48–09:52 | **Poprawka bezpieczeństwa:** strona nie serwuje już plików testów/dokumentacji, hasło usunięte z kodu klienta. |
| 09:52–10:05 | **GitHub:** utworzenie prywatnego repozytorium i wypchnięcie kodu; po drodze rozwiązane problemy z tokenem/uprawnieniami. |
| 10:05–10:15 | **Walidacja:** W3C HTML (0 komunikatów) i CSS (0 błędów), kontrola JS/JSON oraz skan sekretów/prywatnych ścieżek. |
| 10:15–10:20 | **Utwardzenie bezpieczeństwa:** skrót hasła przeniesiony do sekretu środowiska na serwerze; testy pilnują, by hasło, skrót ani prywatna ścieżka nigdy nie trafiły do repo. |

## Koszt eksperymentu

Wszystkie liczby pochodzą z logów sesji (zużycie tokenów raportowane przez
dostawcę modelu, OpenRouter) i obejmują obie powyższe sesje.

| Miara | Wartość |
|---|---|
| Model | `deepseek/deepseek-v4.1-flash` |
| Tury asystenta | 520 |
| Tokeny wejściowe | 563 119 |
| Tokeny wyjściowe | 384 584 |
| Tokeny rozumowania | 201 916 |
| Odczyt z cache | 82 717 312 |
| **Łącznie przetworzone tokeny** | **≈ 83,7 mln** |
| **Koszt modelu (USD)** | **≈ $1,13** |
| Hosting / baza danych | darmowe (Cloudflare Pages + KV, plan darmowy) |
| Hosting kodu | darmowe (prywatne repo GitHub) |

Czyli kompletny, przetestowany i wdrożony produkt kosztował **około jednego
dolara** w zużyciu modelu. Większość wolumenu tokenów to tanie *odczyty z cache*
(rozmowa wysyłana ponownie jako kontekst); płatne wejście i wyjście to mały
ułamek.

*(Koszt według rozliczenia OpenRouter; liczby tokenów to sumy z logów sesji.
Wartości są przybliżone.)*

## Na co naprawdę poszedł czas

Większość czasu to **iteracja**, nie pisanie:

- **Budowa funkcji** (około połowy czasu) — każdą funkcję pisano, wdrażano i klikało na żywej stronie.
- **Pętle poprawek** (około ćwierć) — człowiek przeglądał, prosił o zmiany („jeden pod drugim", „zrób pytanie ogólne"), a AI poprawiało i wdrażało ponownie.
- **Bezpieczeństwo i pakowanie** (około ćwierć) — testy, dokumentacja, zrzuty, poprawki bezpieczeństwa i prywatne repo na GitHubie.

Po co to zapisywać? Po to: kompletny, przetestowany i wdrożony produkt powstał w
około **dwóch krótkich sesjach**, prowadzony zwykłymi poleceniami — i właśnie to
czyni go dobrym przykładem tego, co *vibe coding* potrafi dziś zrobić.
