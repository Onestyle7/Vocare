# Vocare · Audyt UX/UI serwisu i aplikacji webowej

**15 grudnia 2026 · rewizja `38369f77` · stan przed poprawkami**

**Postęp prac i zrzuty po poprawkach** · [17 grudnia 2026](#postep-2026-12-17) · [16 grudnia 2026](#postep-2026-12-16). Oceny i pierwotne dowody poniżej opisują stan z 15 grudnia.

[Podsumowanie](#podsumowanie) · [Oceny](#oceny) · [Zakres i dowody](#metoda) · [Ścieżki](#sciezki) · [Problemy](#problemy) · [Ekrany](#ekrany) · [WCAG](#wcag) · [System UI](#system) · [Heurystyki](#heurystyki) · [Plan zmian](#plan) · [Wizja](#wizja)

<a id="podsumowanie"></a>

## Executive Summary

**49/100. Najpierw zabezpieczyć pracę użytkownika i uporządkować pierwszy krok po rejestracji.** Najlepszy fragment Vocare to moment, w którym użytkownik widzi własne CV obok formularza i może przejść od oceny dokumentu do konkretnej poprawki. Najsłabszy to ciągłość zadania. Osoba zainteresowana kreatorem może po rejestracji trafić na pusty pulpit, po wpisaniu ogłoszenia dowiedzieć się o braku tokenów, a po szybkiej edycji wyjść bez wysłania ostatniej zmiany.

| Decyzja produktowa | Najmocniejszy dowód | Co powinno być prawdą po zmianie |
|---|---|---|
| Zabezpieczyć zapis przed kolejnym wydaniem | 01–02. Szybkie wyjście z CV i zapis nowej notatki w planie nie wysłały danych | Każdy potwierdzony zapis przeżywa ponowne otwarcie. Przy problemie można odzyskać treść |
| Rozdzielić dwie decyzje o zgodach | 03. Na 360 px widać opcje cookies, lecz kliknięcie trafia w inną warstwę | Każda widoczna decyzja ma dokładnie odpowiadający jej obszar interakcji |
| Poprowadzić od obietnicy do wyniku | 04–06, 13–14. Ogólny powrót na pulpit, martwy link i utrata wybranej oferty | Po logowaniu użytkownik wraca do wybranego narzędzia z zachowanym kontekstem |
| Uwiarygodnić informację o danych i pieniądzach | 07–09, 15–17. Awaria wygląda jak brak danych, parametr URL wywołuje sukces płatności, kalkulator zmienia kwotę | Stan pochodzi z właściwego źródła, a koszty są znane przed wykonaniem pracy |
| Zachować charakter marki i usunąć bariery obsługi | 10, 18–23. Obca wizytówka, niewidoczne kontrolki, kontrast i obsługa klawiaturą | Treść i działania są dostępne przy każdej szerokości oraz bez ruchomych dekoracji |

**Warto zachować** ciemne powierzchnie, fioletowy akcent, wyraźny logotyp, przykład przejścia od profilu do CV, prostotę strony `/start`, podział edycji i podglądu na telefonie, tworzenie osobnej kopii przy dopasowaniu CV oraz możliwość niezależnej zmiany dwóch preferencji prywatności. Każdy z tych elementów pomaga zrozumieć ofertę lub zachować kontrolę.

**Największa rozbieżność jakościowa** występuje między starannie skomponowanym marketingiem a sytuacjami wyjątkowymi. Obcy identyfikator na profilu, angielski ekran po błędnym linku i symulacja terminala podczas oczekiwania pozostawiają wrażenie niedokończonych komponentów demonstracyjnych. To ocena projektowa. Nie ma podstaw do wnioskowania, kto ani w jaki sposób wygenerował interfejs.

### Produkt, odbiorcy i założenia

Z tras, cennika, modelu profilu i kontrolerów wynika, że Vocare łączy doradztwo zawodowe, analizę rynku, oferty, plan nauki i przygotowanie dokumentu. Publiczne poradniki i kalkulator dostarczają wartości przed założeniem konta. Model przychodowy łączy bezpłatną edycję, Premium oraz jednorazowe pakiety tokenów. W badanym wariancie cennika Free pozwala zachować 3 CV, Premium 25, miesiąc kosztuje 29 zł, opcjonalny kwartał 69 zł, a pakiet 500 tokenów 19 zł. Warunki próby i rabatu zależą od konta i konfiguracji. To odczyt badanej wersji, bez potwierdzenia oferty produkcyjnej.

| Zakładana sytuacja użytkownika | Zadanie i kryterium powodzenia | Największe ryzyko |
|---|---|---|
| Ma konkretną ofertę i mało czasu | Dopasować CV, sprawdzić treść, uzyskać dokument do wysłania | Ponowne przepisywanie oferty, utrata pracy, niejasny eksport |
| Rozważa zmianę zawodu lub dopiero zaczyna | Zrozumieć rekomendację i wykonać pierwszy krok planu | Rozbudowany profil, pusty pulpit, niedostępne szczegóły planu |
| Porównuje warunki pracy | Zweryfikować kwotę, przeczytać objaśnienia, zdecydować o dalszym kroku | Błędne przetworzenie kwoty, reklama nad wynikiem |
| Wraca po zakupie lub przerwie | Rozpoznać stan konta, odnaleźć dokument i wznowić pracę | Sprzeczne potwierdzenia i błędy odczytu przedstawione jako brak treści |

Segmenty oraz znaczenie pierwszego zapisanego CV jako miary aktywacji są **hipotezami**. Bez wywiadów, danych o ruchu i sprzedaży nie można ustalić udziałów segmentów, skali porzuceń ani finansowej wartości poszczególnych zmian.

<a id="oceny"></a>

## UX/UI Scorecard

| Obszar | /10 | Uzasadnienie |
|---|---:|---|
| UX | 5 | Moduły odpowiadają realnym zadaniom. Gubią kontekst między sobą, a dwie ścieżki zapisu zawodzą |
| UI | 6 | Czytelny kierunek marki i dobre zestawienie edycji z dokumentem. Słaby tekst pomocniczy, obce elementy i zbyt wiele równorzędnych powierzchni |
| Responsywność | 5 | Większość dokumentów mieści się w oknie. Na tablecie wypada menu, na telefonie sterowanie planem i część formularza pod banerem |
| Accessibility | 4 | Są komponenty Radix, etykiety i poprawny powrót fokusu z menu. Pozostają bariery klawiatury, zasłonięty fokus, kontrast i brak nazw |
| Design System | 5 | Istnieją zmienne semantyczne i warianty komponentów. Osobne implementacje akcji, tła i typografii utrudniają spójne poprawki |
| CRO | 5 | `/start` dobrze wyjaśnia darmowy zakres. Słabiej wypada przekazanie celu, wiarygodność liczb i moment ujawnienia ceny |
| Mikrointerakcje | 4 | Są szkielety, potwierdzenia i komunikaty zapisu. Część sygnałów sukcesu, braku danych oraz postępu nie odpowiada faktycznemu stanowi |
| UX Writing | 5 | Przystępne objaśnienia w kreatorze sąsiadują z niespójnymi nazwami, angielską walidacją i nadmiernymi obietnicami |
| Postrzegana wydajność | 5 | Widoki zadaniowe mają lekkie stany przejściowe, ale pobierają zbędne zasoby, a niektóre czekają na niezależne dane |
| **Razem** | **44/90** | **44 ÷ 90 × 100 = 48,89 → 49/100** |

Oceny są eksperckie, z równą wagą dziewięciu kategorii. 0 oznacza brak możliwości realizacji zadania, 5 działającą ścieżkę z poważnymi wyjątkami, 8 spójne zachowanie także w trudnych stanach, 10 dopracowanie potwierdzone badaniami i pomiarami. Za wzorzec klasy Linear, Stripe, Apple, Vercel i Notion przyjęto przewidywalność, ciągłość pracy, hierarchię i jakość obsługi błędów. Wynik nie mierzy zgodności prawnej, retencji ani pozycji wobec tych marek. Problemy P0 zachowują pierwszeństwo niezależnie od średniej.

<a id="metoda"></a>

## Metoda i zakres dowodów

- Analiza tras Next.js, layoutów, stanów, stylów, komponentów, warstwy danych i powiązanych kontraktów .NET. Uwzględniono mapę projektu oraz specyfikację jakości CV z `.agents/instructions/`. Aplikacja Flutter jest poza zakresem audytu strony.
- Lokalna kopia źródeł, produkcyjna kompilacja Next.js 16.2.1 w trybie webpack, Node 22.23.2, Playwright 1.58.0 i Chromium 145.0.7632.6 bez interfejsu graficznego. Język `pl-PL`, DPR 1, dotyk do 768 px włącznie, domyślnie ciemny motyw. Testowano wymiary okna w pikselach CSS.
- Serwer API zastąpiono lokalnymi odpowiedziami testowymi dla konta pustego, uzupełnionego, wymagającego akceptacji i stanów awarii. Edytor i graf otrzymały przykładowe obiekty również w serii pustego konta. Odpowiedzi są deterministyczne, bez bazy zapisującej zmiany. Przykładowy dokument zwrócony po wyborze pustego CV służy wyłącznie do sprawdzenia nawigacji i obsługi edytora. O trwałości wnioskowano na podstawie **wysłanych żądań i kodu**, nie z samego odświeżenia.
- W bazowej serii publicznej brak zalogowanej sesji, w dodatkowej próbie cennika wymuszono odpowiedź 401 dla gościa. Aktywowano opcję kwartalną. W serii podstawowej odrzucono opcjonalne cookies, kolejne scenariusze obejmowały pierwszą wizytę, oba okna zgód, tryb ograniczonego ruchu, motyw jasny oraz awarie. Zewnętrzny ruch przeglądarki blokowano. Dla kontroli profilu podstawiono oryginalny pobrany plik modelu 3D.
- **218 próbek** = 23 publiczne wejścia × 6 szerokości + 10 chronionych × 6 + te same 10 z danymi × 2. Dodatkowe interakcje i próby skrajne są poza tą liczbą. [Arkusz pomiarów](reports/ux-audit-2026-12-15/pomiary.csv) zawiera trasy, rozmiary, tytuły, strukturę dokumentu, reguły axe i transfer. `public`, `empty`, `full` odpowiadają trzem seriom. Brak wersji axe oznacza brak skanu. HTTP dotyczy odpowiedzi końcowej, także po przekierowaniu.
- Zrzuty przy ustaleniach pokazują stan w chwili pomiaru. Przebieg zapisu, ruch, fokus i obszary kliknięć opisano oddzielnie. Pomiar wysokości dokumentu nie obejmuje pełnej zawartości wewnętrznych paneli przewijania.
- Bez dostępu do zachowań rzeczywistych klientów, produkcyjnego backendu, rzeczywistych operacji AI, poczty, Google OAuth i rozliczenia Stripe. Nie oceniano zgodności przepisów, podatków, trafności modelu ani jakości każdego tekstu blogowego. Nie wykonano testów na fizycznych urządzeniach, w Safari, Firefox, NVDA, VoiceOver ani TalkBack.

| Grupa | Zweryfikowane wejścia lub reprezentanci szablonów |
|---|---|
| Oferta | `/`, `/start`, `/assistant`, `/market-analysis`, `/resume-creator`, `/roadmap`, `/pricing`, `/salary-calculator` |
| Treści | `/blog`, `/blog/cv`, `/blog/strona/2`, `/blog/cv/cv`. W kompilacji rozpoznano 133 adresy artykułów, 4 kategorie i dalsze strony listy. Próbki pokrywają szablony |
| Konto i wyjątki | `/sign-up`, `/sign-in`, `/forgot-password`, `/reset-password`, `/maintenance`, kontrolowany adres 404 |
| Prywatność | `/preferences`, `/privacy-policy`, `/terms-of-service` oraz archiwa `/2025-12-22` i `/2026-10-13` pod regulaminem |
| Aplikacja | `/dashboard` i podstrony `profile`, `profile/payments`, `assistant`, `market-analysis`, `resume`, `roadmap`, `salary-calculator`. Osobne przestrzenie `/resume/[resumeId]` i `/roadmap/[roadmapId]` |

<a id="sciezki"></a>

## Najważniejsze ścieżki użytkownika

| Intencja | Przebieg badanej wersji | Najkrótsza sensowna ścieżka docelowa |
|---|---|---|
| Utworzyć CV z kampanii | [Start][public-start-390] → [rejestracja][signupCTA] → [ponowne logowanie][registered] → [lista CV po symulowanym sukcesie][loggedIn] → „Stwórz CV” → wybór pustego CV → [edytor][firstCV] | Zachować powrót do modułu. Przy jednoznacznej intencji otworzyć wybór metody od razu, bez tworzenia dokumentu w tle |
| Utworzyć CV ze strony funkcji | [Kreator][public-cv-390] → „Sprawdź za darmo” → [rejestracja][landing] z powrotem do ogólnego pulpitu → samodzielne szukanie narzędzia | Nazwany przycisk → konto → wybrana funkcja |
| Wybrać ścieżkę zawodową | Pulpit → profil → 5 etapów → doradca → sprawdzenie salda → rekomendacja → oferta → ponowny wybór sposobu tworzenia CV | Dane potrzebne do rekomendacji → koszt i decyzja → uzasadniona rekomendacja → oferta w kreatorze |
| Wrócić do planu | Lista → graf → zaznaczenie → ponowne kliknięcie → szczegóły. Dodana notatka znika po przeładowaniu | Lista lub graf z zachowanym wyborem → jednoznaczne szczegóły → trwały następny krok |
| Kupić dostęp | Wybór okresu → rejestracja lub logowanie → cennik z domyślnym okresem. Osobno przetestowano ekran powrotu z płatności | Wybrany wariant → konto → podsumowanie zweryfikowanej ceny → płatność → potwierdzenie i powrót do zadania |
| Odzyskać dostęp | Polski formularz → angielskie potwierdzenie → angielska zmiana hasła albo logowanie bez powodu przekierowania | Jeden język i komunikat dla każdego wyniku, możliwość ponowienia wysyłki |

Każdy wiersz łączy przetestowane odcinki i analizę przekierowań. Kroki po usługach zewnętrznych sprawdzono na stanach kontrolnych. Nie były to pełne transakcje produkcyjne.

<a id="problemy"></a>

## Rejestr problemów i rekomendacji

**49 ustaleń** · 3 P0 (01–03) · 24 P1 (04–27) · 19 P2 (28–46) · 3 P3 (47–49).

### Indeks według zadania

| Obszar | Przejdź do ustalenia |
|---|---|
| CV | [01 Zapis](#u01) · [06 Link do kreatora](#u06) · [11 Szkice](#u11) · [13 Oferta](#u13) · [27 Usuwanie](#u27) · [32 Audyt](#u32) · [33 Eksport](#u33) |
| Kariera i plan | [02 Notatki](#u02) · [18 Klawiatura](#u18) · [19 Graf](#u19) · [20 Tablet](#u20) · [31 Tworzenie planu](#u31) · [34 Raport](#u34) · [35 Oczekiwanie](#u35) |
| Konto i prywatność | [03 Dwie warstwy](#u03) · [17 Reset](#u17) · [21 Widoczność](#u21) · [24 Rejestracja](#u24) · [44 Język](#u44) · [46 Dokumenty](#u46) |
| Pulpit i profil | [05 Pierwszy krok](#u05) · [07 Awarie](#u07) · [08 Historia](#u08) · [10 Wizytówka](#u10) · [12 Import](#u12) · [25 Formularz](#u25) |
| Koszty i zakup | [14 Tokeny](#u14) · [15 Potwierdzenie](#u15) · [16 Okres](#u16) · [29 Porównanie](#u29) |
| Marketing i nawigacja | [04 Cel](#u04) · [26 Obietnice](#u26) · [28 Przykład](#u28) · [30 Menu](#u30) · [45 Newsletter](#u45) · [49 Szerokość](#u49) |
| Kalkulator i treści | [09 Kwota](#u09) · [36 Promocja](#u36) · [37 Karty](#u37) · [38 Wyszukiwanie](#u38) · [39 Stopka i tabele](#u39) |
| Wspólne wzorce | [22 Kontrast](#u22) · [23 Nazwy](#u23) · [40 Struktura](#u40) · [41 Ruch](#u41) · [42 Transfer](#u42) · [43 Komponenty](#u43) · [47 Korekta](#u47) · [48 Motyw](#u48) |

Ścieżki plików są względem `frontend/`, z wyjątkiem jawnie oznaczonych ścieżek `VocareWebAPI/` w katalogu głównym. W nagłówkach podano priorytet, trudność i pewność. **S** to lokalna zmiana tekstu, stylu lub zachowania, **M** obejmuje kilka stanów lub komponentów, **L** wymaga decyzji produktowej, integracji lub modelu danych. **Wysoka** pewność oznacza odtworzenie albo jednoznaczny kontrakt w kodzie, **średnia** ocenę heurystyczną lub zależność od środowiska. Wpływ biznesowy jest prognozą ryzyka, bez przypisywania zmierzonej straty.

### P0 · Blokady i utrata pracy

<a id="u01"></a>

#### 01. Wyjście z edytora przed automatycznym zapisem gubi zmianę · P0 · M · wysoka

**Gdzie i dowód.** `/resume/ux1`, [edytor na komputerze][full-editor-1440]. `features/resume/components/ResumeComponent.tsx` · `CVCreator`, okolice wierszy 1963 i 4579. `lib/hooks/useAutosave.ts` · `useAutosave`, sprzątanie efektu od 186. Zmieniłem imię „Ala” na „TestSzybkie” i od razu użyłem przycisku powrotu. Nawigacja zajęła 77 ms. Po 2,6 s liczba POST wynosiła zero. Nowy tekst był w pamięci lokalnej, ponowne otwarcie pokazało „Ala”. W [próbie kontrolnej][saveControl] z odczekaniem 2,6 s wystąpił POST do akcji i aktualizacja `cvs/update/ux1` z odpowiedzią 200.

**Problem i skutek.** Opóźnienie wynosi 2 s, odmontowanie usuwa oczekujące wywołanie. Użytkownik może wysłać starszą wersję dokumentu. **Ryzyko biznesowe** obejmuje utratę zaufania do podstawowej funkcji i zgłoszenia o znikających danych.

**Zalecenie.** Po zmianie pokazać „Niezapisane zmiany”, następnie „Zapisuję…” i dopiero po odpowiedzi „Zapisano”. Przy wyjściu uruchomić zaległy zapis i zaczekać. W razie błędu pozostawić treść, ponowienie i świadome wyjście. Sprawdzić również mobilne Wstecz, zamknięcie karty, pracę offline i odpowiedzi przychodzące w odwrotnej kolejności.

<a id="u02"></a>

#### 02. „Zapisz zmiany” w nowej notatce zachowuje ją tylko na otwartej planszy · P0 · L · wysoka

**Gdzie i dowód.** `/roadmap/ux2`, `features/roadmap/components/RoadmapReactFlowPage.tsx` · `RoadmapReactFlowPage`, `createNoteAtPosition` i `saveEditedNode` (2068–2093, 2471–2540), `features/roadmap/components/RoadmapDetailsPage.tsx` · `RoadmapDetailsPage`. [Formularz][noteForm] → [widoczna notatka][noteSaved] → [po przeładowaniu][noteReload]. „Sprawdź kurs SQL” z opisem zniknęło. W ciągu 2 s brak POST. Kod zmienia lokalne węzły, wywołania trwałej aktualizacji dotyczą faz i kroków z identyfikatorem.

**Problem i skutek.** Zamknięcie edycji komunikuje zapis, lecz użytkownik traci własny plan działań. **Ryzyko biznesowe** to rezygnacja z powrotów do planu. Wynik dotyczy nowej notatki. Trwałość własnych kafelków, tekstów i połączeń wymaga osobnych prób.

**Zalecenie.** Zapewnić tworzenie, aktualizację i odczyt notatki przypisanej do planu, wraz z położeniem. Do tego czasu wyłączyć dodawanie albo uprzedzić o tymczasowości przed wpisaniem treści i umożliwić jej skopiowanie. Test odbioru powinien odtworzyć treść po ponownym zalogowaniu w innym oknie.

<a id="u03"></a>

#### 03. Baner cookies zasłania obowiązkowe decyzje i przepuszcza kliknięcia do innej warstwy · P0 · M · wysoka

**Gdzie i dowód.** Pierwsze wejście na `/dashboard` z oczekującym dokumentem, 360 × 800. `components/SupportComponents/CookieBanner.tsx` · `CookieBanner`, `features/legal/components/LegalConsentModal.tsx` · `LegalConsentModal` (119–125, 201–251), `app/(app)/layout.tsx` · `AppLayout`, `components/ui/dialog.tsx` · `DialogOverlay`. [Przed zaznaczeniem][legalBanner] i [po zaznaczeniu dokumentu testowego][legalClick]. Baner od y=527 nakrywa wylogowanie i akceptację. „Tylko niezbędne” ma wyłączoną obsługę wskaźnika, próba kliknięcia trafia w tło modalu. Pod tekstem banera, na y=602–638, test klikalności znajduje aktywną akceptację dokumentów. Nie wysłano akceptacji.

**Problem i skutek.** Widoczna odmowa jest niedostępna, a ukryty przycisk innej decyzji jest osiągalny. **Ryzyko biznesowe** obejmuje niemożność świadomego przejścia do konta, skargi i spory o intencję działania.

**Zalecenie.** Utrzymywać jedną aktywną warstwę. Na czas wymaganej akceptacji schować baner, pozostawić opcjonalne cele wyłączone, zapewnić widoczne wylogowanie i przewijalność dokumentu. Następnie pokazać niezależny wybór cookies. Zachować blokadę dostępu do chronionych danych. Zweryfikować kliknięcia w środku i na krawędziach przycisków, Tab, Shift+Tab i powiększenie.

### P1 · Przerwane zadania, wiarygodność i dostęp do funkcji

<a id="u04"></a>

#### 04. Rejestracja po wejściu z konkretnego narzędzia gubi cel · P1 · M · wysoka

**Gdzie i dowód.** `/` i cztery strony funkcji. `app/(marketing)/main-components/Hero.tsx` · `Hero` oraz komponenty `Hero` w `app/(marketing)/assistant/components/Hero.tsx`, `app/(marketing)/market-analysis/components/Hero.tsx`, `app/(marketing)/resume-creator/components/Hero.tsx`, `app/(marketing)/roadmap/components/Hero.tsx` i obsługa powrotu w `proxy.ts`. Na każdej z pięciu stron główne CTA prowadzi pod adres `/dashboard`. Po kliknięciu na [stronie głównej][public-home-390] i w kreatorze adres powrotu w rejestracji wskazywał pulpit. [Start kampanii][public-start-390] zachowuje `/dashboard/resume`.

**Problem i skutek.** Ogólne „Sprawdź za darmo” ukrywa wymóg konta oraz różnicę między bezpłatną edycją a płatnym AI. Po logowaniu trzeba ponownie rozpoznać właściwy moduł. **Ryzyko biznesowe** to porzucenie między założeniem konta a pierwszym rezultatem.

**Zalecenie.** Przekazać dozwolony cel powrotu właściwy dla strony wraz z intencją. W kreatorze użyć „Załóż konto i utwórz CV”, obok „Edycja i pobieranie bez opłat”. W doradcy przedstawić warunki rekomendacji. Dla zalogowanych od razu otwierać zadanie. Zachować kontekst także po przełączeniu rejestracja–logowanie.

<a id="u05"></a>

#### 05. Pusty pulpit prezentuje statystyki przed pierwszym działaniem · P1 · M · wysoka

**Gdzie i dowód.** `/dashboard`, [konto nowe][empty-dash-390] i [uzupełnione][full-dash-1440]. `app/(app)/dashboard/page.tsx` · `DashboardPage`, `features/dashboard/components/summary-card.tsx` · `SummaryCard`, `features/dashboard/components/attributes-card.tsx` · `AttributesCard` i `features/dashboard/components/progress-double-card.tsx` · `ProgressDoubleCard`. Dwa panele proszą o uzupełnienie profilu, niżej są wskaźniki i historia transakcji. W pierwszym ekranie telefonu brak przycisku realizującego tę prośbę.

**Problem i skutek.** Pusta przestrzeń powiększa wizualną wagę braku danych. Wartość 0% sugeruje pomiar, choć np. wynagrodzenia mogą być nieznane. **Ryzyko biznesowe** to brak aktywacji i mylne przekonanie, że darmowy kreator wymaga pełnego profilu.

**Zalecenie.** Dla nowego konta dać dwa czytelne wejścia „Utwórz CV” i „Wybierz kierunek kariery”, z pierwszeństwem ostatniej intencji. Przy drugim pokazać import i krótkie wyjaśnienie profilu. Po powrocie wyświetlać ostatni dokument lub zadanie. Pokazywać wskaźniki przy wystarczających danych, historię płatności przenieść niżej.

<a id="u06"></a>

#### 06. „Otwórz kreator CV” kończy się błędem 404 · P1 · S · wysoka

**Gdzie i dowód.** `/dashboard/assistant`, krok 3 dla pustego profilu. `features/assistant/components/GenerateRecommendationFail.tsx` · `GenerateRecommendationFail`, wiersz 132. Kliknięcie na [ekranie zachęty][assistantStable] otwiera `/resume` i [ekran błędu][assistant404]. Lista działa pod `/dashboard/resume`.

**Problem i skutek.** Jednoznaczna obietnica wyprowadza z aplikacji do ślepego zaułka. **Ryzyko biznesowe** to utrata użytkowników jeszcze przed pierwszym dokumentem.

**Zalecenie.** Zmienić cel na `/dashboard/resume`, dodać test kliknięcia i wspólną definicję adresu listy. Dopisać w 404 powrót do pulpitu dla osoby z aktywną sesją.

<a id="u07"></a>

#### 07. Awaria odczytu udaje brak dokumentów, profilu lub analizy · P1 · M · wysoka

**Gdzie i dowód.** Kontrolowane 503 przy zalogowanym koncie. Każdy z czterech wariantów ma inny, mylący wynik.

| Miejsce i element odpowiedzialny | Zachowanie w teście | Stan docelowy |
|---|---|---|
| `/dashboard/resume` · `app/(app)/dashboard/resume/page.tsx`, `page` → `ResumeDashboard` | [„Brak CV”, Basic][failureList]. Błąd mapowany na pustą listę i brak limitów | Nie zastępować znanego planu domyślnym. Ponowić pobranie listy |
| `/resume/ux1` · `app/(app)/resume/[resumeId]/page.tsx`, `ResumeDetailPage` | [Ekran 404][failureCv] wywołany przy braku obiektu po błędzie | Rozdzielić brak obiektu, wygasłą sesję i błąd usługi |
| `/dashboard/assistant` · `features/assistant/components/MainPageAssisstant.tsx`, `AssistantPage` (120–146) | [Prośba o aktualizację][failureRec] mimo dostępnego profilu | Przywrócić odczyt rekomendacji bez ponownego wypełniania |
| `/dashboard/market-analysis` · `features/market-analysis/components/DetailedMarketAnalysis.tsx`, `DetailedMarketAnalysis` i `features/market-analysis/components/NoMarketAnalysisState.tsx`, `NoMarketAnalysisState` | [„Brak analizy rynku” oraz generowanie za 50 tokenów][failureMarket] | Bezpłatne „Spróbuj ponownie” przed ofertą kolejnej analizy |

**Problem i skutek.** Użytkownik może uznać, że jego praca zniknęła, i powtórzyć ją lub rozważyć kolejny zakup. **Ryzyko biznesowe** obejmuje zgłoszenia i spory o zużycie tokenów. Nie stwierdzono ponownego obciążenia.

**Zalecenie.** Obsługiwać oddzielnie odczyt w toku, sukces z danymi, potwierdzony brak, brak wymaganego kroku, niedostępność i utratę sesji. Zachować ostatni potwierdzony wynik z opisem aktualności. Dla każdego modułu przetestować 200 z pustą odpowiedzią, 404, 503 i odzyskanie połączenia.

<a id="u08"></a>

#### 08. Brak historii płatności unieruchamia cały pulpit · P1 · M · wysoka

**Gdzie i dowód.** `/dashboard`, `app/(app)/dashboard/page.tsx` · `DashboardPage` (17–33), `app/(app)/dashboard/loading.tsx` · `Loading`. Trzy kolejne oczekiwania na podsumowanie, atrybuty i 50 transakcji. Samo 503 historii dało [błąd całej strony][paymentFail]. Podczas oczekiwania jest jeden ogólny wskaźnik.

**Problem i skutek.** Dostępne informacje o karierze zależą od najwolniejszego lub niedostępnego panelu. **Ryzyko biznesowe** to wzrost odczuwanej awaryjności i odświeżeń.

**Zalecenie.** Po sprawdzeniu sesji i wymaganych zgód uruchamiać niezależne odczyty równolegle. Rezerwować miejsce pod każdą kartę, a odczyt historii ograniczyć do liczby widocznych pozycji. Błąd historii z ponowieniem pokazać w jej karcie. Sprawdzić zachowanie przy opóźnieniu pojedynczego odczytu o 5 s.

<a id="u09"></a>

#### 09. Kalkulator zmienia 8 000,50 zł w 800 050 zł · P1 · M · wysoka

**Gdzie i dowód.** `/salary-calculator` i współdzielony widok pulpitu. `features/salary-calculator/components/SalaryCalculator.tsx` · `SalaryCalculator.handleAmountChange`, `components/ui/slider.tsx` · `Slider`. Po wklejeniu „8 000,50” w wersji publicznej [pole pokazało 800050][salaryDecimal], a suwak zgłosił 60000. Kod usuwa wszystko poza cyframi. [Próba dla 8000][salaryDetail] pozwala normalnie otworzyć szczegóły umowy.

**Problem i skutek.** Wynik wygląda precyzyjnie, mimo że dotyczy innej kwoty. Pole i suwak operują na różnych zakresach. **Ryzyko biznesowe** to utrata wiarygodności kalkulatora i marki. Wniosek dotyczy wejścia, bez oceny stawek podatkowych.

**Zalecenie.** Rozpoznawać polski zapis, spacje nierozdzielające i grosze. Jeśli obsługiwane są wyłącznie całe złote, jawnie poprosić o korektę przed obliczeniem. Uzgodnić zakresy lub opisać granicę suwaka. Sprawdzić również wklejenie kwoty z „zł”, wartość pustą, ujemną i spoza zakresu.

<a id="u10"></a>

#### 10. Cudza wizytówka 3D może zastąpić cały profil ekranem błędu · P1 · S · wysoka

**Gdzie i dowód.** `/dashboard/profile`, `features/profile/components/ProfileDetails.tsx` · `ProfileDetails` (440–447), `features/profile/components/ProfileCard.jsx` · `App` i `Band`. [Przy 1440 px][profileOK1440] i [1920 px][profileOK1920] przy danych „Ala Testowa” widnieje identyfikator „Guillermo Rauch” z wydarzenia Vercel. Po zablokowaniu `tag.glb` z assets.vercel.com [zniknęła zawartość profilu][profileMissing]. Ponowienie przy trwającej blokadzie nie pomogło. Oryginalny model był osiągalny podczas próby kontrolnej.

**Problem i skutek.** Duża lewa część strony nie pomaga edytować danych, a obce nazwisko przypomina pomyłkę kont. Zewnętrzna zależność może zablokować zwykłą edycję. **Ryzyko biznesowe** to nieufność przy powierzaniu CV. Nie znaleziono dowodu ujawnienia danych innego klienta.

**Zalecenie.** Usunąć demonstracyjny identyfikator i jego wstępne ładowanie. Odzyskane miejsce przeznaczyć na podsumowanie profilu, brakujące informacje i edycję sekcji. Jeżeli pozostanie dekoracja, ładować ją warunkowo i izolować jej błąd. Test odbioru z wyłączonym WebGL i niedostępną domeną musi pozostawić formularz używalny.

<a id="u11"></a>

#### 11. Edytor zależy od pamięci lokalnej już w czasie renderowania · P1 · M · wysoka

**Gdzie i dowód.** `/resume/ux1`, `features/resume/components/ResumeComponent.tsx` · `CVCreator` (około 299, 364, 465, 498–545). W logu serwera powtarza się `ReferenceError: localStorage is not defined`, a w przeglądarce przy bezpośrednim wejściu błąd React #419 z odzyskaniem widoku. Wymuszenie `SecurityError` przy odczycie pamięci dało [błąd edytora][storage], podczas gdy [lista działała][storageCheck]. Klucze takie jak `personalInfo` i `experiences` są wspólne.

**Problem i skutek.** Ustawienia prywatności mogą uniemożliwić edycję. Niejasne pierwszeństwo kopii lokalnej i serwerowej utrudnia odzyskanie szkicu. **Ryzyko biznesowe** obejmuje problemy z obsługą dokumentów na współdzielonych urządzeniach. Nie potwierdzono odczytu danych pomiędzy kontami.

**Zalecenie.** Inicjalizować edytor z otrzymanego dokumentu. Opcjonalny szkic odczytywać dopiero po uruchomieniu klienta z obsługą odmowy i braku miejsca. Ograniczyć dane, rozdzielić konto, dokument i wersję, ustalić czyszczenie po wylogowaniu. Nowszą wersję proponować do odzyskania z datą.

<a id="u12"></a>

#### 12. Import profilu proponuje pliki odrzucane przez serwer · P1 · S · wysoka

**Gdzie i dowód.** `/dashboard/profile`, „Uzupełnij profil z CV”. `features/profile/components/UploadCvButton.tsx` · `UploadCvButton` (12, 36, 57) dopuszcza PDF, DOC i DOCX bez kontroli wielkości. `VocareWebAPI/UserManagement/Controllers/UserProfileController.cs` · `UserProfileController` (113–123) przekazuje plik do `VocareWebAPI/UserManagement/Services/Implementations/CvParserService.cs` · `CvParserService` (26, 51–58), gdzie akceptowany jest wyłącznie PDF do 2 MiB. Dowód z kodu obu warstw.

**Problem i skutek.** Użytkownik czeka na wynik operacji, która musi się nie udać dla oferowanego formatu. **Ryzyko biznesowe** to porzucenie importu i ręcznego uzupełniania profilu.

**Zalecenie.** Obok przycisku podać „PDF do 2 MB, najlepiej z tekstem możliwym do zaznaczenia”. Uzgodnić dokładny limit bajtów, ograniczyć wybór i walidować przed wysyłką. Rozróżnić za duży plik, niewłaściwy format, brak tekstu i niedostępność usługi. Zostawić ręczne wprowadzenie danych.

<a id="u13"></a>

#### 13. Oferta pracy znika w przejściu do CV · P1 · M · wysoka

**Gdzie i dowód.** `/dashboard/assistant` → `/dashboard/resume`. `features/assistant/components/CareerPathSection.tsx` · `CareerPathSection` (278), `app/(app)/dashboard/resume/page.tsx` · `page`, `proxy.ts`. Przy [Junior Data Analyst][jobPath] „Stwórz cv” zawiera tylko `?create=1`. Zalogowany widzi [ogólny wybór metody][deadline], gość wraca przez rejestrację z samą ścieżką, bez parametru otwarcia.

**Problem i skutek.** Trzeba pamiętać stanowisko, odnaleźć ogłoszenie i wkleić je ponownie. **Ryzyko biznesowe** to przerwanie przejścia z dopasowania oferty do użycia generatora.

**Zalecenie.** Przekazać dozwolony identyfikator oferty, zweryfikować dostęp, wstępnie wypełnić stanowisko i opis. Pokazać źródło, wybór bazowego CV i koszt przed zatwierdzeniem. Nie umieszczać treści CV ani ogłoszenia w adresie. Obsłużyć wygaśnięcie oferty i sesji.

<a id="u14"></a>

#### 14. Koszt AI pojawia się po włożeniu pracy · P1 · M · wysoka

**Gdzie i dowód.** `/dashboard/resume` · `features/resume/components/resumeDashboard.tsx`, `ResumeDashboard` (567–722), `/dashboard/assistant` · `features/assistant/components/NoRecommendationsState.tsx`, `NoRecommendationsState` oraz `features/billing/components/ServiceCostConfirmationDialog.tsx` · `ServiceCostConfirmationDialog`. Konto bez tokenów przechodzi przez [wybór][create] i [wypełnianie ogłoszenia][jobOffer], po czym widzi [0/20][costCV]. Doradca po „Wygeneruj” pokazuje [0/60][cost] z zapowiedzią pobrania mimo braku środków.

**Problem i skutek.** Potwierdzenie chroni przed przypadkową decyzją, ale pojawia się za późno, by wybrać inną drogę bez straty czasu. **Ryzyko biznesowe** to poczucie ukrytej opłaty i wyjście z procesu zakupu.

**Zalecenie.** Przy każdej metodzie podać koszt właściwy dla konta i dostępne saldo. Dla braku środków użyć „Potrzebujesz 20 tokenów. Masz 0”, „Zobacz opcje” i „Utwórz puste CV bez opłat”. Zachować tekst po powrocie. Przed płatną operacją powtórnie potwierdzić aktualną cenę i uniemożliwić podwójne wysłanie.

Koszty bazowe w `VocareWebAPI/Shared/Data/AppDbContext.cs` · `AppDbContext` (316–349) odpowiadają tabeli cen. Analiza profilu kosztuje 60, rynku 50, generowanie z profilu lub dopasowanie po 20, ocena CV 10 tokenów. Wyświetlana decyzja musi uwzględnić bieżące uprawnienia planu.

<a id="u15"></a>

#### 15. Sam adres powrotu wystarcza do wyświetlenia sukcesu płatności · P1 · M · wysoka

**Gdzie i dowód.** `/dashboard/profile/payments?success=true`, `features/billing/components/PaymentsDashboardClient.tsx` · `PaymentsDashboardClient` (61–80), `app/(app)/dashboard/profile/payments/page.tsx` · `PaymentsPage`. [„Płatność powiodła się”][paySuccess] pojawia się bez identyfikatora sesji i bez transakcji w danych testowych. Przy `false` jest [anulowanie][payCancel]. Kod wiąże powiadomienie z parametrem. Serwer osobno udostępnia zweryfikowane podsumowanie dla analityki.

**Problem i skutek.** Użytkownik dostaje pozytywny sygnał bez rozstrzygnięcia, co kupił i czy środki są dostępne. Status Free sam w sobie nie wyklucza zakupu tokenów. **Ryzyko biznesowe** to ponowienia płatności i reklamacje. Test nie zmienił salda ani uprawnień.

**Zalecenie.** Do czasu odpowiedzi pokazać „Sprawdzamy płatność”. Potwierdzenie oprzeć na stanie transakcji użytkownika i rozróżnić pakiet, próbę i subskrypcję. Obsłużyć opóźnienie aktualizacji, odświeżenie, brak identyfikatora i niepowodzenie. W Free zastąpić dominujące wyłączone „Anuluj subskrypcję” działaniem „Porównaj plany”.

<a id="u16"></a>

#### 16. Wybór kwartału nie przechodzi przez logowanie · P1 · M · wysoka

**Gdzie i dowód.** `/pricing`, `features/billing/components/PricingInteractive.tsx` · `PricingInteractive` (35–45, 98–115), `features/billing/components/BillingPeriodSwitch.tsx` · `BillingPeriodSwitch`. W wariancie z aktywnym kwartałem wybrano [69 zł kwartalnie][priceReal]. Próba prowadzi do [rejestracji][fromQuarter] z powrotem wyłącznie do `/pricing`. Po logowaniu z tym powrotem [wybrany jest miesiąc za 29 zł][pricingBack]. Stan początkowy to `monthly`.

**Problem i skutek.** Użytkownik musi ponowić wybór i może przeoczyć zmianę częstotliwości rozliczeń. **Ryzyko biznesowe** to wyjście przy podsumowaniu lub rozpoczęcie zakupu innego wariantu. Nie testowano końcowej opłaty.

**Zalecenie.** Zachować plan i okres przez logowanie. Po powrocie ponownie pobrać uprawnienia, cenę i próbę oraz poprosić o świadome potwierdzenie warunków odnowienia. Gdy wariant wygasł, wyjaśnić zmianę przed dalszą akcją.

<a id="u17"></a>

#### 17. Błędny link resetujący hasło przenosi do logowania bez wyjaśnienia · P1 · S · wysoka

**Gdzie i dowód.** `app/(auth)/reset-password/page.tsx` · `ResetPasswordPage` przekazuje `error`. `app/(auth)/sign-in/page.tsx` · `SignIn` i `features/auth/components/SignInForm.tsx` · `SignInFrom` odczytują `reason`. [Wejście bez tokenu][public-reset-390] pokazuje zwykłe logowanie. [Kontrola z reason][loginSession] wyświetla przyczynę. Błąd walidacji istniejącego linku używa w kodzie tego samego wadliwego przekierowania.

**Problem i skutek.** Osoba bez hasła wraca do pola hasła bez instrukcji. **Ryzyko biznesowe** to utrata powracających użytkowników i dodatkowa obsługa odzyskiwania konta.

**Zalecenie.** Użyć wspólnego kodu komunikatu oraz widocznego „Link jest nieprawidłowy lub wygasł. Poproś o nowy link”. Dodać przycisk wysyłki i powrót do logowania. Nie wyświetlać surowych wyjątków z serwera.

<a id="u18"></a>

#### 18. Szczegóły kroku planu są niedostępne w badanej ścieżce klawiaturowej · P1 · M · wysoka

**Gdzie i dowód.** `/roadmap/ux2`, `features/roadmap/components/RoadmapReactFlowPage.tsx` · `RoadmapReactFlowPage` (`onNodeClick`, ok. 2209), `features/roadmap/components/RoadmapNodeDetailsSheet.tsx` · `RoadmapNodeDetailsSheet`. Przy 390 i 1440 px Enter zaznaczył kafelek „Zbuduj raport w Excelu”, Spacja również nie otworzyła dialogu. W próbie wskaźnikiem po [pierwszym wyborze][graphKeys390] liczba dialogów wynosiła zero, po [kolejnym][graphKeys390again] jeden. Powtórzenie od świeżego widoku na komputerze dało ten sam wynik dla kliknięć.

**Problem i skutek.** Zaznaczenie wygląda jak zakończona akcja, lecz użytkownik nie widzi treści i statusu zadania. **Ryzyko biznesowe** to wykluczenie części użytkowników z pracy z planem oraz niewykorzystanie wygenerowanego materiału.

**Zalecenie.** Udostępnić jednoznaczne „Otwórz krok” pod Enter i kliknięciem, oddzielić od zaznaczenia i przesuwania. Po zamknięciu wrócić fokusem do wybranego kroku. Dodać zsynchronizowaną listę etapów z tymi samymi akcjami, również do zmiany kolejności bez przeciągania.

<a id="u19"></a>

#### 19. Sterowanie grafem wypada pod ekran telefonu · P1 · M · wysoka

**Gdzie i dowód.** `/roadmap/ux2`, `app/(app)/roadmap/[roadmapId]/page.tsx` · `RoadmapDetailRoute` oraz `features/roadmap/components/RoadmapReactFlowPage.tsx` · `RoadmapReactFlowPage` (2582–2666). [390 × 844][empty-graph-390] ma początek „Zoom Out” na y=857 i „Fit View” na y=883. Przy [360 × 800][empty-graph-360] dopasowanie zaczyna się na y=839. Przy [768 px][empty-graph-768] wraca do okna. Nagłówek zawija się, plansza odejmuje stałe 89 px, rodzic ucina nadmiar.

**Problem i skutek.** Zbliżenie jest częściowo widoczne, przywrócenie całego widoku znika. Widoczną akcją w nagłówku pozostaje „Usuń”. **Ryzyko biznesowe** to rezygnacja z planu na telefonie.

**Zalecenie.** Zastosować układ z wierszem nagłówka o naturalnej wysokości i resztą na graf. Uwzględnić obszary bezpieczne telefonu. Przenieść usuwanie do menu, zapewnić „Pokaż cały plan” i nazwy po polsku. Sprawdzić długie tytuły, obrót i zmianę wysokości pasków przeglądarki.

<a id="u20"></a>

#### 20. Menu na stronie planu znajduje się poza ekranem tabletu · P1 · S · wysoka

**Gdzie i dowód.** `/roadmap` przy 768 px. `app/(marketing)/roadmap/components/Features.tsx` · `Features` (160–167), `app/(marketing)/layout.tsx` · `Layout`, `components/MobileComponents/MobileNav.tsx` · `MobileNav`. [Dokument ma 936 px][roadWidth]. Przycisk otwierania menu jest na x=852–916. Od progu `md` włącza się układ z minimum 800 px, rozszerzający rodzica flex.

**Problem i skutek.** Na tablecie w pierwszym widoku użytkownik nie ma widocznego dostępu do nawigacji. **Ryzyko biznesowe** obejmuje utratę przejść do narzędzi i cennika.

**Zalecenie.** Nadać elementom elastycznym `min-width: 0`, składać sekcję według faktycznie dostępnego miejsca i włączyć duży wariant dopiero gdy się mieści. Nie maskować problemu globalnym przycinaniem. Testować 767, 768, 769 i 820 px wraz z otwarciem menu.

<a id="u21"></a>

#### 21. Fokus rejestracji znika za banerem, a ustawienia nie mieszczą się poziomo · P1 · M · wysoka

**Gdzie i dowód.** `/sign-up` i każda pierwsza wizyta, `components/SupportComponents/CookieBanner.tsx` · `CookieBanner` (od 66), `features/auth/components/SignUpForm.tsx` · `SignUpForm`. [360 px po przejściu Tab][focus360]. Czwarty przystanek, potwierdzenie hasła, zajmuje y=549–595, piąty, przycisk wysłania, y=619–665. Baner od y=527 nakrywa oba w całości. W [800 × 360][cookie360landscape] rozwinięta warstwa ma 418 px i zaczyna się na y=−58. Przy [320 px][banner320] przycisk ustawień zaczyna się na x=322.

**Problem i skutek.** Piszący traci orientację i może nie dotrzeć do ustawień. **Ryzyko biznesowe** to niedokończona rejestracja i niezamierzone wybory.

**Zalecenie.** Dla niewielkiej szerokości zawijać akcje i ograniczyć wysokość z przewijaniem wnętrza. Rezerwować pod banerem miejsce w przewijanej treści i przenosić aktywne pole nad przeszkodę albo zastosować poprawnie obsługiwany dialog wyboru. Utrzymać porównywalną widoczność akceptacji i odmowy. Powtórzyć test z klawiaturą ekranową.

<a id="u22"></a>

#### 22. Tekst podstawowych akcji i opisów ma za słaby kontrast · P1 · M · wysoka

**Gdzie i dowód.** [Strona główna][public-home-1440], `app/(marketing)/main-components/Hero.tsx` · `Hero`, `components/ui/assistant-button.tsx` · `Button`. Pomiary axe przy 390 px i kontrola kolorów w CSS. Pozostałe źródła w tabeli.

| Przykład | Kolory po uwzględnieniu tła | Kontrast |
|---|---|---:|
| „Sprawdź za darmo”, 14 px | biały na `#7B7DF5` | 3,44:1 |
| Opis w hero, 14 px, lekki krój | `#7B7C83` na `#16161A` | 4,34:1 |
| Podpisy liczb, 10 px | `#686A71` na `#16161A` | 3,34:1 |
| „Pobierz” w `features/resume/components/ResumeComponent.tsx` · `CVCreator` | biały na `#915EFF` | 4,00:1 |
| „Dobry fundament” w `features/resume/components/CvAnalysisDrawer.tsx` · `CvAnalysisDrawer` | `#E17100` na `#FAF8FF` | 3,03:1 |
| Podpis grupy menu w `features/dashboard/sidebar/components/dashboard-sidebar.tsx` · `DashboardSidebar` | `#515255` na `#17181C` | 2,27:1 |
| Stopka dokumentu `features/marketing/components/LegalDocument.tsx` · `LegalDocument` | `#737373` na `#0A0A0A` | 4,17:1 |

**Problem i skutek.** Nawet akcja prowadząca do rejestracji oraz znaczenie oceny CV wymagają większego wysiłku. **Ryzyko biznesowe** to pomijanie warunków oferty i niedostępność funkcji przy słabym wzroku lub mocnym świetle.

**Zalecenie.** Zachować markowy fiolet jako akcent. Osobno zdefiniować pary tło–tekst dla wypełnionych przycisków, linków, opisów, ostrzeżeń i sukcesów. Wymagać minimum 4,5:1 dla zwykłego tekstu w używanych stanach. Zmierzyć rzeczywiste tło gradientu, hover i fokus. Nie doliczać wyłączonych kontrolek do naruszeń kontrastu aktywnych elementów.

<a id="u23"></a>

#### 23. Część akcji i wskaźników nie ma dostępnej nazwy · P1 · M · wysoka

**Gdzie i dowód.** W `features/dashboard/header/components/dashboard-header.tsx` · `DashboardHeader` (30–45) link profilu bez danych jest pustym przystankiem Tab. W `features/resume/components/ResumeComponent.tsx` · `CVCreator` na 1440 px axe zgłasza pięć przycisków bez nazwy, w tym dwa wyłączone i jeden wybór rozwijany. W `features/resume/components/CvAnalysisDrawer.tsx` · `ScoreBar` w [otwartym audycie][audit] osiem pasków nie ma nazw. W `components/ui/slider.tsx` · `Slider` właściwy element z rolą suwaka nie identyfikuje kwoty. W [liście planów][full-roads-1440] dotyczy to również menu akcji w `features/roadmap/components/RoadmapDashboardPage.tsx` · `RoadmapDashboardPage`.

**Problem i skutek.** Dostępne drzewo interfejsu nie wyjaśnia celu kontrolek. **Ryzyko biznesowe** to utrata samodzielności użytkowników czytników ekranu i błędne akcje.

**Zalecenie.** Pusty link zamienić na „Uzupełnij profil”. Dodać nazwy z obiektem, np. „Opcje planu Analiza danych”. Powiązać suwak z etykietą i wartością w złotych, a wskaźnik z nazwą sekcji oraz wynikiem. Jeśli wykres tylko powtarza tekst, ukryć dekorację przed technologią asystującą. Sprawdzić odczyt na żywo.

<a id="u24"></a>

#### 24. Obowiązkowa decyzja jest za przyciskiem utworzenia konta · P1 · S · wysoka

**Gdzie i dowód.** `/sign-up`, `features/auth/components/SignUpForm.tsx` · `SignUpForm` (72–210), `features/auth/dal/schemas.ts`. Po czterech polach następuje wysłanie, potem logowanie i dopiero warunki. Przy powrocie z kampanii zaproszenie do logowania jest też nad polami. Kolejne próby dały [mieszane komunikaty walidacji][invalid] i [błąd wymaganej akceptacji][consentError]. Po sukcesie [trzeba ponownie podać dane logowania][registered].

**Problem i skutek.** Naturalna kolejność czytania zachęca do wysłania niekompletnego formularza. Zasady hasła wychodzą na jaw po próbie. **Ryzyko biznesowe** to zbędne błędy w najważniejszym formularzu i utrata użytkowników tuż po rejestracji.

**Zalecenie.** Kolejność powinna obejmować pola z zasadami hasła, wymagane warunki, osobno opisaną dobrowolną zgodę i główną akcję. Jeden link logowania wystarczy. Ustawić typ e-mail, podpowiedzi autouzupełniania i polskie błędy. Po sukcesie jasno wyjaśnić następny krok, zachować adres powrotu i wstępnie uzupełnić e-mail, jeśli pozwala na to przepływ sesji.

<a id="u25"></a>

#### 25. Formularz profilu wymaga decyzji i danych bez wyjaśnienia ich celu · P1 · L · wysoka

**Gdzie i dowód.** `/dashboard/profile` → „Edytuj”. `features/profile/components/ProfileForm.tsx` · `ProfileForm`, `components/SupportComponents/steps/StepOne.tsx` · `StepOne`, `components/SupportComponents/steps/StepTwo.tsx` · `StepTwo`, `components/SupportComponents/steps/ProgressBar.tsx` · `StepProgress`, `features/profile/profileSchema.ts` (65–91). [Pierwszy etap][step1] wymaga wyboru typu osobowości i pokazuje „Required”. Dostępna jest opcja nieznanego typu. [Drugi etap][step2] wymaga kraju, adresu z przykładem pełnej ulicy i dziewięciocyfrowego telefonu. Telefon jest walidowany tak samo dla każdego kraju. Nazwy pięciu kroków znikają na telefonie.

**Problem i skutek.** Wybór ścieżki kariery zaczyna się od pytań, których związku z rekomendacją nie widać. Format telefonu stanowi barierę dla części odbiorców. **Ryzyko biznesowe** to rezygnacja, wpisywanie fikcyjnych danych i słabsza jakość personalizacji.

**Zalecenie.** Ustalić z właścicielem modelu minimalny zestaw danych dla każdego celu. Rozpocząć od celu i doświadczenia, pozwolić pominąć typ osobowości, dane kontaktowe zbierać przy użyciu w dokumencie, jeśli kontrakt na to pozwala. Dodać „Krok 2 z 5 · Kontakt”, sens każdego pytania, zapis szkicu i ostrzeżenie o utracie zmian. Uzgodnić format telefonu z krajem.

<a id="u26"></a>

#### 26. Obietnice skuteczności wykraczają poza pokazane dowody · P1 · S · wysoka

**Gdzie i dowód.** `app/(marketing)/main-components/Hero.tsx` · `Hero` (18–19), `app/(marketing)/assistant/components/Hero.tsx` · `Hero` (21–23), `app/(marketing)/main-components/HowItWorks.tsx` · `HowItWorks` (53). Przy liczbach „99%”, „1200+”, [„95%” i „46% więcej rozmów”][public-advisor-390] brak metodologii. Instrukcja mówi o linku i „w 100% odporne na ATS”, podczas gdy [formularz][jobOffer] oczekuje opisu, a `CvAnalysisDrawer` wyjaśnia ograniczenia oceny. To dowód niespójności komunikacji. Prawdziwość liczb pozostaje niezweryfikowana.

**Problem i skutek.** Osoba może oczekiwać odczytania dowolnego adresu i gwarancji przejścia selekcji. **Ryzyko biznesowe** to rozczarowanie po zakupie i spadek wiarygodności całej oferty.

**Zalecenie.** Każdej liczbie przypisać źródło, definicję, okres i próbę lub ją wycofać. Użyć weryfikowalnej obietnicy „Wklej treść ogłoszenia. Zobacz, które wymagania widać w Twoim CV i co warto doprecyzować”. Pokazać przykład poprawki z zachowaniem faktów o kandydacie.

<a id="u27"></a>

#### 27. Klawiatura trafia w niewidoczny przycisk usunięcia CV · P1 · S · wysoka

**Gdzie i dowód.** `/dashboard/resume`, `features/resume/components/resumeDashboard.tsx` · `ResumeDashboard` (430–467). Na 1440 px, ze wskaźnikiem poza kartą, piętnaste naciśnięcie Tab ustawiło fokus na [niewidocznym przycisku][hiddenDelete]. Po zakończeniu przejścia stan `:focus-visible` był prawdziwy, a wyliczone `opacity` równe 0. Enter otworzył [„Usunąć CV?”][delConfirm]. Escape wrócił do niewidocznego przycisku. Nie usunięto dokumentu. Osobno w `components/ui/input.tsx` · `Input` i `app/globals.css` · `.input-profile` [pierwsze pole rejestracji po Tab][inputTab] nie zmieniło obrysu, koloru, tła ani cienia.

**Problem i skutek.** Użytkownik traci pozycję klawiatury, a nieoznaczona akcja dotyczy usunięcia pracy. Dialog potwierdzenia ogranicza skutki. W polu tekstowym pozostaje możliwość orientacji po kursorze, więc ten drugi wynik oznacza słaby sygnał, bez osobnego orzeczenia o naruszeniu. **Ryzyko biznesowe** obejmuje niepewność podczas zarządzania dokumentami.

**Zalecenie.** Zapewnić widoczność akcji na fokusie i przy fokusie wewnątrz karty, dodać nazwę „Usuń CV [nazwa]”, czytelny obrys oraz nazwę dokumentu w potwierdzeniu. Sprawdzić cały cykl otwarcia i anulowania bez myszy. Wprowadzić wspólny styl aktywnego pola.

### P2 · Istotne usprawnienia

<a id="u28"></a>

#### 28. Najlepszy przykład produktu jest omijany przez „Dowiedz się więcej” · P2 · S · średnia

**Gdzie i dowód.** `/`, `app/(marketing)/page.tsx` · `MainPage`, `app/(marketing)/main-components/Hero.tsx` · `Hero`, `app/(marketing)/main-components/product-showcase/ProductShowcase.tsx` · `ProductShowcase`. „Zaplanuj całą Swoją Karierę” to szeroka obietnica. Przycisk przewija do [sekcji explore][homeMore], w próbie 1440 px na około 3784 px, pomijając wcześniejszą [historię Marty][homeExample]. Przy 390 px strona ma 12 133 px, a bardziej skupione `/start` 3748 px.

**Problem i skutek.** Przed zobaczeniem wyniku trzeba zrozumieć kilka nazw narzędzi. Sama długość nie przesądza o jakości. **Ryzyko biznesowe** to słabsze zrozumienie, za co warto zapłacić.

**Zalecenie.** Przetestować tytuł „Wybierz kierunek kariery i przygotuj CV pod ofertę”. Drugą akcję „Zobacz przykład” skierować do demonstracji. Zestawić na jednej osi cel, przykładowy wynik i właściwą akcję. Ograniczyć powtórzenia tej samej obietnicy w sekcjach funkcji i procesu.

<a id="u29"></a>

#### 29. Porównanie planów na telefonie opiera się na pamięci · P2 · M · wysoka

**Gdzie i dowód.** [Cennik 390 px][public-price-390], `app/pricing/page.tsx` · `PricingPage`, `features/billing/components/PricingInteractive.tsx` · `PricingInteractive`, `features/billing/components/PricingCard.tsx` · `PricingCard`, `features/billing/components/PricingFaq.tsx` · `PricingFaq`. Dokument ma 5743 px. Pierwsze akcje Free, Premium i pakietu zaczynają się odpowiednio na y=919, 1774 i 2560. Koszty działań są poniżej kart.

**Problem i skutek.** Osoba zainteresowana jedną poprawką CV musi przewijać długie listy korzyści i zapamiętać, co obejmuje każda opcja. **Ryzyko biznesowe** to rezygnacja lub błędny wybór modelu zakupu.

**Zalecenie.** Zacząć od krótkiego porównania „Edycja gratis”, „Jednorazowy pakiet”, „Stały dostęp”. Pokazać przykład kosztu jednego zadania, kwoty i okresy. Rozwinąć szczegóły na żądanie, zachowując warunki próby i odnowienia bezpośrednio przy CTA. Weryfikować rozumienie różnicy między 20 tokenami a minimalnym zakupem pakietu.

<a id="u30"></a>

#### 30. Nawigacja nie odzwierciedla sesji i zmienia nazwy tych samych miejsc · P2 · M · wysoka

**Gdzie i dowód.** `components/MobileComponents/MobileNav.tsx` · `MobileNav` (71–74), `components/SectionsComponents/Header.tsx` · `Header`, `features/blog/components/Header.tsx` · `Header`, `features/dashboard/sidebar/components/dashboard-sidebar.tsx` · `DashboardSidebar`. Zalogowane konto na `/pricing` widzi [„Zaloguj się”][realLoginMenu], po kliknięciu trafia na [pulpit][loginRedirect]. Menu mobilne używa stałej wartości gościa. Występują pary Doradca/Asystent, Cennik/Pakiety, Kreator/Kreator CV. Blog ma odrębny, skrócony nagłówek.

**Problem i skutek.** Użytkownik może sądzić, że sesja wygasła albo że podobne etykiety oznaczają inne narzędzia. **Ryzyko biznesowe** to powtarzanie logowania i omijanie modułów.

**Zalecenie.** Wspólnie definiować trasy i etykiety dla wszystkich nagłówków. Dla aktywnej sesji pokazać „Wróć do pulpitu”. Wyraźnie rozdzielić „Cennik” od „Płatności”. Zachować prostsze menu kampanii i działający powrót fokusu po Escape.

<a id="u31"></a>

#### 31. Tworzenie planu zaczyna się przed poznaniem warunku wstępnego · P2 · S · wysoka

**Gdzie i dowód.** `/dashboard/roadmap`, `features/roadmap/components/RoadmapDashboardPage.tsx` · `RoadmapDashboardPage` (730–837). [Dialog bez ścieżek kariery][roadCreate] zawiera informację o braku rekomendacji, dwie akcje ratunkowe, sześć horyzontów czasowych i nieaktywny przycisk utworzenia. Lista oferuje rozpoczęcie tworzenia.

**Problem i skutek.** Użytkownik wybiera okres, mimo że nie może zakończyć zadania. **Ryzyko biznesowe** to przerwanie przejścia od doradcy do planu.

**Zalecenie.** Przy potwierdzonym braku ścieżek już na liście pokazać „Najpierw wybierz kierunek kariery” z akcją do doradcy i powrotem do planu. Odróżnić brak od błędu pobierania. Wybór okresu i potwierdzenie pokazać, gdy jest już dla czego tworzyć plan.

<a id="u32"></a>

#### 32. Audyt CV podpowiada, ale nie prowadzi jednoznacznie do poprawki · P2 · M · wysoka

**Gdzie i dowód.** `/resume/ux1`, `features/resume/components/CvAnalysisDrawer.tsx` · `CvAnalysisDrawer` (333–414), `features/resume/components/ResumeComponent.tsx` · `CVCreator` (2164, 4310). W [wyniku testowym 67/100][audit] brak stanowiska jest trafnie wyjaśniony. Podpowiedź „Uzupełnij stanowisko” to zwykły blok. Kliknięcie nagłówka sekcji rozwija opis i wywołuje nawigację do formularza, lecz [panel pozostaje otwarty][auditJump].

**Problem i skutek.** Na telefonie edytowane pole pozostaje za warstwą oceny. Strzałka jednocześnie sugeruje przejście i rozwinięcie. **Ryzyko biznesowe** to mała liczba wdrożonych wskazówek i ograniczona wartość powtórnej analizy.

**Zalecenie.** Zostawić wynik ogólny i komunikat o braku stanowiska bez kary 0/100. Dodać „Ustaw stanowisko” i „Edytuj doświadczenie”. Rozwijanie ma pokazywać uzasadnienie, edycja zamykać panel i kierować fokus do właściwego pola. Po poprawce umożliwić powrót do tej samej rekomendacji z informacją, kiedy obliczono wynik.

<a id="u33"></a>

#### 33. „Pobierz PDF” uruchamia druk, a pomiar wyprzedza decyzję użytkownika · P2 · M · wysoka

**Gdzie i dowód.** [Podgląd CV][preview] i pasek działań, `features/resume/components/mobile/MobileCvEditor.tsx` · `ActionBar`, `features/resume/components/ResumeComponent.tsx` · `CVCreator.downloadPDF` (2268–2359). Po kliknięciu pojawiła się ramka drukowania. Kod wywołuje `trackEvent('Download')` przed `win.print()`. W bezokienkowym Chromium brak zdarzenia pobrania. Działania okna systemowego nie zweryfikowano.

**Problem i skutek.** Aby uzyskać plik, trzeba znać opcję zapisu z drukowania. Anulowanie może wyglądać w pomiarze jak osiągnięcie celu. **Ryzyko biznesowe** to mylna ocena aktywacji i zgłoszenia o braku pliku.

**Zalecenie.** Zapewnić bezpośredni eksport tekstowego PDF albo użyć „Drukuj lub zapisz PDF” z krótką instrukcją, także na telefonie. Mierzyć osobno intencję, utworzenie pliku i błąd. Wydruk wielostronicowy, polskie znaki, format A4, działające linki i możliwość zaznaczenia tekstu sprawdzić w zapisanym pliku.

<a id="u34"></a>

#### 34. Raport rynku traci tekst w PDF, a data nie wyjaśnia aktualności · P2 · M · wysoka

**Gdzie i dowód.** [Analiza rynku][full-analysis-1440], `features/market-analysis/components/DetailedMarketAnalysis.tsx` · `DetailedMarketAnalysis` (439–505, 653). Pobrano `vocare-market-analysis.pdf`, 164 208 bajtów. Kod przenosi obraz z płótna jako JPEG do PDF, opis „Data” bierze dzień otwarcia. Blok błędu dwukrotnie wywołuje identyczny komunikat.

**Problem i skutek.** Trudniej wyszukać i skopiować dane lub odczytać je czytnikiem. Data eksportu może zostać odebrana jako data analizy. **Ryzyko biznesowe** to obniżona wartość płatnego raportu i wątpliwości co do świeżości wyników.

**Zalecenie.** Generować tekst, nagłówki i tabele w strukturze PDF. Dodać opis wykresów oraz dostępny widok HTML. Rozróżnić „Analiza z …” i „Eksport z …”, a przy braku daty źródłowej tego nie maskować. Przy awarii pokazać jedno powiadomienie z ponowieniem.

<a id="u35"></a>

#### 35. Animowany terminal ogłasza sukces według zegara · P2 · S · wysoka

**Gdzie i dowód.** `/dashboard/assistant`, `features/assistant/components/MainPageAssisstant.tsx` · `AssistantPage`, `features/market-analysis/components/LoadingTerminal.tsx` · `TerminalDemo` (7–65). Kod odtwarza m.in. „npm vocare init”, rzekomą aktualizację `data/user_profile.ts`, po 6,5 s sukces, po 7 s „almost ready”. Sekwencja korzysta ze stałych opóźnień. Nie uruchamiano płatnej generacji.

**Problem i skutek.** Przy dłuższym oczekiwaniu techniczny język i pozornie zakończony proces dezorientują. **Ryzyko biznesowe** to odświeżenia, ponowienia i wątpliwości co do przetwarzania danych.

**Zalecenie.** Oprzeć statusy na odpowiedzi usługi. Jeśli brak szczegółowego postępu, wystarczy „Przygotowujemy rekomendacje na podstawie profilu”. Przy dłuższym oczekiwaniu wyjaśnić możliwość bezpiecznego wyjścia tylko wtedy, gdy operację można wznowić. Sukces zarezerwować dla gotowego wyniku.

<a id="u36"></a>

#### 36. Stała promocja przykrywa wyniki i końcowe linki · P2 · S · wysoka

**Gdzie i dowód.** `/salary-calculator` i `/blog`, `features/marketing/components/PromoSticky.tsx` · `PromoBar` (254–277). Domyślne progi wynoszą 500 px przewinięcia lub 15 s. Na 390 px po przewinięciu o 580 px [promocja zasłania porównanie][promo], na końcu [nakłada się na stopkę bloga][blogFooter]. Można ją zamknąć.

**Problem i skutek.** Użytkownik musi przerwać porównywanie kwot lub czytanie. **Ryzyko biznesowe** to więcej zamykania reklam i mniej zaufania do bezpłatnych narzędzi.

**Zalecenie.** Umieścić propozycję po wyniku lub sekcji poradnika. Jeśli pozostaje stała, zarezerwować jej przestrzeń, chować przy stopce i w trakcie wpisywania. Zachować istniejące oczekiwanie na decyzję o cookies i zapamiętanie zamknięcia.

<a id="u37"></a>

#### 37. Blog stawia tagi przed tytułem, a siatka ma sztywne minimum · P2 · S · wysoka

**Gdzie i dowód.** `/blog`, kategorie i paginacja, `features/blog/components/BlogListing.tsx` · `BlogListing` (32), `features/blog/components/ArticleCard.tsx` · `ArticleCard`. Na [390 px][public-blog-390] pierwsza karta ma 529 px, pięć tagów poprzedza tytuł, cała lista ma 15 545 px. Na [320 px][blog320] szerokość dokumentu wynosi 340 px. Minimum kolumny to 320 px przed doliczeniem marginesów.

**Problem i skutek.** Skanowanie tytułów wymaga czytania mniej istotnej treści i wielu przewinięć. Przy wąskim oknie pojawia się również ruch poziomy. **Ryzyko biznesowe** to mniej wejść z listy do trafnych odpowiedzi.

**Zalecenie.** Użyć elastycznego minimum kolumny ograniczonego przez szerokość rodzica. Priorytet nadać tytułowi, jednej kategorii i krótkiej zapowiedzi. Na telefonie porównać obecną kartę z kompaktowym wariantem z miniaturą. Zachować czytelną paginację i bieżący numer strony.

<a id="u38"></a>

#### 38. Wyszukiwarka pokazuje artykuły dla przypadkowego ciągu · P2 · S · średnia

**Gdzie i dowód.** `/blog`, `features/blog/components/SearchView.tsx` · `SearchView` i `features/blog/utils/constants.ts` · `FUSE_OPTIONS`. Fraza „zzzzxyz321” zwróciła m.in. [tekst o kryzysie w połowie kariery][blogIrrelevant]. Dla siedemnastu liter x jest [prawidłowy brak wyników][blogNoResults]. Próg dopasowania w kodzie wynosi 0,8.

**Problem i skutek.** Wynik pozornie trafny może być mniej pomocny od uczciwego braku dopasowań. Jeden przypadek nie ustala jakości całego indeksu. **Ryzyko biznesowe** to słabsze odkrywanie powiązanych treści.

**Zalecenie.** Skalibrować dopasowanie na ręcznie ocenionych zapytaniach, np. „CV”, „urlop”, „zmiana branży”, ich literówkach i ciągach kontrolnych. Premiować trafienia tytułu i odrzucać bardzo słabe wyniki. Zachować sygnalizowanie wyszukiwania i propozycje kategorii przy braku wyników.

<a id="u39"></a>

#### 39. Linki stopki i szerokie tabele utrudniają obsługę bloga · P2 · M · wysoka

**Gdzie i dowód.** `features/blog/components/Footer.tsx` · `FooterLinkGroup`, `features/blog/components/MarkdownComponents.tsx` · `Table` (136–142), `app/blog/[category]/[slug]/page.tsx` · `BlogPage`. W stopce axe oznacza 14 linków na próbkę, np. TikTok ma 48,8 × 16 px i za bliskich sąsiadów. W [artykule o CV][articleTable] dwie z trzech tabel mają 413 i 480 px w obszarze 348 px. Mimo `tabIndex=-1` i ostrzeżenia axe, w powtórzeniu na 390 px ósmy Tab osiągnął pierwszy kontener, a strzałka przesunęła go o 40 px. W tym Chromium nie potwierdzono blokady klawiatury. Są też zgłoszenia o ośmiu nienazwanych, wyłączonych polach listy kontrolnej.

**Problem i skutek.** Łatwo trafić w sąsiedni link, a ostatnie kolumny można przeoczyć. **Ryzyko biznesowe** to utrata dostępu do dalszych treści, danych i preferencji.

**Zalecenie.** Zwiększyć wysokość linków i odstępy. Przy rzeczywistym przepełnieniu nadać obszarowi tabeli nazwę i dostęp z klawiatury, zasygnalizować dalsze kolumny. Do statycznej listy użyć treści ze stanem opisanym słownie. Sprawdzić strzałki w innych silnikach oraz odczyt nagłówków tabel. Podobnie zbadać karuzelę `app/(marketing)/resume-creator/components/Features.tsx` · `Features`.

<a id="u40"></a>

#### 40. Tytuły kart i struktura głównej treści słabo wspierają orientację · P2 · M · wysoka

**Gdzie i dowód.** `app/(marketing)/layout.tsx` · `Layout`, `app/(app)/dashboard/layout.tsx` · `DashboardLayoutPage` (31–37), `app/(auth)/layout.tsx` · `Layout`, `app/(app)/resume/[resumeId]/page.tsx` · `ResumeDetailPage`. W DOM strony głównej są dwa `main`, pulpit ma dwa, analiza rynku trzy, formularze konta i edytor zero. Tytuł karty w badanych widokach konta i narzędzi to „Vocare”. W nowym pulpicie brak H1. Na rejestracji jeden z dwóch H1 jest na telefonie ukryty.

**Problem i skutek.** Trudno odróżnić karty, ominąć powtarzalną nawigację i rozpoznać bieżącą stronę. **Ryzyko biznesowe** to pomyłki podczas pracy równolegle z ofertą i dokumentem.

**Zalecenie.** Ustalić jeden aktywny główny obszar na widok, widoczny nagłówek zadania, logiczne poziomy sekcji i odnośnik pomijający menu. Dodać tytuły „Kreator CV · Vocare” i „Płatności · Vocare”. Liczba H1 jest wskazówką diagnostyczną, sam wynik licznika nie przesądza o WCAG.

<a id="u41"></a>

#### 41. Ograniczenie ruchu nie obejmuje formularzy i filmu kampanii · P2 · M · wysoka

**Gdzie i dowód.** `app/(marketing)/start/page.tsx` · `StartLandingPage` (131–137), `app/(auth)/layout.tsx` · `Layout`, `components/magicui/scroll-based-velocity.tsx` · `VelocityScroll`. Przy emulacji `prefers-reduced-motion: reduce` czas zapętlonego filmu na `/start` wzrósł z 1,10 do 2,40 s, a napis na logowaniu przesunął się z −11,40% do −4,90%. Film nie ma widocznej pauzy. Demonstracja produktu na stronie głównej zawiera już plakat i tekstowy opis.

**Problem i skutek.** Ruch konkuruje z decyzją lub wpisywaniem danych i może powodować dyskomfort. **Ryzyko biznesowe** to wyjście z formularza lub kampanii.

**Zalecenie.** W trybie ograniczonym zastosować nieruchomy plakat, ręczne uruchomienie i statyczny logotyp. W trybie standardowym zapewnić pauzę albo ograniczyć czas automatycznego ruchu. Objąć tą samą zasadą CSS, wideo i animacje sterowane skryptem.

<a id="u42"></a>

#### 42. Pierwsze otwarcie pobiera media i kod poza bieżącym zadaniem · P2 · M · wysoka

**Gdzie i dowód.** `app/(marketing)/main-components/product-showcase/ProductShowcasePreview.tsx` · `ProductShowcasePreview`, `app/(marketing)/start/page.tsx` · `StartLandingPage`, `app/(auth)/layout.tsx` · `Layout`, `components/SupportComponents/SafeSpline.tsx` · `SafeSpline`, `features/profile/components/ProfileCard.jsx` · `App`. Bez interakcji na 390 px strona główna zainicjowała cztery żądania MP4, z czego trzy odpowiadały łącznie za ok. 4,75 MB transferu. Profil mobilny pobrał prawie tyle samo JS co komputerowy, choć dekoracji nie widać. Szczegóły niżej w pomiarach wydajności.

**Problem i skutek.** Transfer i wykonywanie skryptów konkurują z formularzem, tekstem i pierwszą interakcją. **Ryzyko biznesowe** to gorsze doświadczenie osób na wolniejszych telefonach. Wielkość transferu nie określa konkretnego opóźnienia.

**Zalecenie.** Najpierw pokazać plakat o właściwych proporcjach. Dopiero przy zbliżeniu do aktywnego przykładu dołączyć źródło jednego filmu. Nie montować ukrytej sceny na telefonie, odroczyć biblioteki 3D do decyzji o wyświetleniu. Zachować izolację awarii z `SafeSpline`. Zweryfikować zależności pakietów przed przypisaniem całego rozmiaru JS do 3D.

<a id="u43"></a>

#### 43. Warianty przycisków i powierzchni rozchodzą się między modułami · P2 · L · wysoka

**Gdzie i dowód.** `components/ui/button.tsx` · `Button`, `components/ui/button-form.tsx` · `ButtonForm`, `components/ui/assistant-button.tsx` · marketingowy `Button`, `app/globals.css`, `features/dashboard/dashboard.css` i `features/dashboard/sidebar/sidebar.css`. Dwie prawie identyczne definicje wariantów różnią się m.in. wysokością domyślną 36/46 px i promieniem. Trzeci system ma własne kolory, wysokości 36/52/56 px i własny fokus. Te same gradienty powtarzają się w panelu i menu.

**Problem i skutek.** Podobne funkcje wyglądają na inną klasę działań. W [doradcy][full-assistant-1440] gradient, numerowane ilustracje i obramowania rywalizują z wyjaśnieniem rekomendacji. W [analizie rynku][full-analysis-1440] mocne jasne podkłady pod tekstem przypominają etykiety, choć część opisuje nagłówki. **Ryzyko biznesowe** to wolniejsze rozpoznanie najważniejszej akcji i rosnący koszt utrzymania wariantów.

**Zalecenie.** Ujednolicić zachowania, nazwy ról, rozmiary i testy stanów we wspólnej bazie komponentów. Zachować swobodniejszy marketing i gęstszy obszar pracy jako jawne warianty. W kartach eksponować wynik i następny krok, dekoracje podporządkować treści.

<a id="u44"></a>

#### 44. Ścieżki odzyskiwania i awarii zmieniają język oraz wygląd usługi · P2 · S · wysoka

**Gdzie i dowód.** `features/auth/components/ForgotPasswordForm.tsx` · `ForgotPasswordForm` i `features/auth/components/ResetPasswordForm.tsx` · `ResetPasswordForm` w tym katalogu. Po polskim formularzu są [„Check your inbox”][forgot] oraz [„Set New Password”][validReset]. `components/SupportComponents/NotFoundView.tsx` · `NotFoundView` pokazuje [„ARE YOU LOST?”][public-oops-390], `app/maintenance/page.tsx` · `Maintenance` pokazuje [„MAIN TENANCE”][public-maint-390] i „SYSTEM STATUS: OFFLINE” przy opisie przerwy w płatnościach.

**Problem i skutek.** W sytuacji podwyższonej niepewności zmieniają się język, dominujący kolor i styl nawigacji. Użytkownik może źle ocenić zakres awarii. **Ryzyko biznesowe** to mniejsza skuteczność odzyskiwania kont i więcej zgłoszeń.

**Zalecenie.** Zachować rozpoznawalny nagłówek i polski język. Zastąpić ozdobny kod błędu tytułem zadania, krótkim wyjaśnieniem i działaniem. Dla przerwy wskazać dotkniętą usługę i możliwość ponowienia. Podawać termin przywrócenia tylko przy wiarygodnej informacji.

<a id="u45"></a>

#### 45. Formularz newslettera wygląda na gotowy, lecz nie zapisuje · P2 · S · wysoka

**Gdzie i dowód.** [Stopka marketingowa][homeFooter], `app/(marketing)/assistant/components/Footer.tsx` · `Footer` (118–141) oraz `features/blog/components/Footer.tsx` · `Footer`. Pole „Email (wkrótce)” jest wyłączone, przycisk z gradientem pozostaje w formularzu z anulowanym wysłaniem. Blog również przeznacza dużą sekcję na niedostępny zapis.

**Problem i skutek.** Akcja o wysokiej wadze wizualnej nie ma rezultatu. **Ryzyko biznesowe** to wrażenie nieczynnej usługi i utrata miejsca na wartościowy następny krok.

**Zalecenie.** Do uruchomienia zapisu usunąć formularz, zostawić kontakt i użyteczne linki. Po wdrożeniu objąć go stanami wysyłki, potwierdzenia, istniejącego zapisu i błędu. Nie utożsamiać zapisu z innymi zgodami.

<a id="u46"></a>

#### 46. Dokumenty są trudne do przeszukania i nie zachowują miejsca powrotu · P2 · S · wysoka

**Gdzie i dowód.** `features/marketing/components/LegalDocument.tsx` · `LegalDocument` oraz `app/(marketing)/preferences/page.tsx` · `PreferencesPage`. Na telefonie [regulamin][public-terms-390] ma 20 904 px, [polityka prywatności][public-privacy-390] 10 616 px. Są nagłówki paragrafów i odnośniki do PDF, bez spisu z kotwicami. „Powrót” prowadzi zawsze do `/`, również w [preferencjach][prefs]. Archiwa korzystają ze wspólnego układu.

**Problem i skutek.** Trudno szybko odnaleźć warunki odnowienia, wycofania zgody czy konkretny paragraf i wrócić do rozpoczętego zadania. **Ryzyko biznesowe** to przerwanie rejestracji lub zakupu podczas weryfikacji warunków.

**Zalecenie.** Generować zwijany spis z istniejących nagłówków i stabilne kotwice. Opisać odnośnik zgodnie z celem „Strona główna” lub zachować bezpieczny wewnętrzny powrót. Utrzymać informacje o wersji, archiwa, PDF oraz niezależne przełączniki. W próbie włączenie analityki pozostawiło reklamy wyłączone.

### P3 · Dopracowanie

<a id="u47"></a>

#### 47. Drobne błędy redakcyjne powtarzają się w widocznych miejscach · P3 · S · wysoka

**Gdzie i dowód.** `app/(auth)/layout.tsx` · `Layout` ma „scieżkę”, `app/(marketing)/assistant/components/Features.tsx` · `Features` ma „funckcjonalności”, `components/SupportComponents/steps/StepTwo.tsx` · `StepTwo` ma „Addres”, `features/roadmap/components/RoadmapDashboardPage.tsx` · `RoadmapDashboardPage` ma „Odswiez sciezki”, a `features/resume/components/resumeDashboard.tsx` · `ResumeDashboard` ma „Twoje cv”.

**Problem i skutek.** Platforma poprawiająca dokumenty zawodowe sama sprawia wrażenie tekstu bez korekty. **Ryzyko biznesowe** to niższa wiarygodność korekty CV.

**Zalecenie.** Wprowadzić „ścieżkę”, „funkcjonalności” lub prościej „możliwości”, „Adres”, „Odśwież ścieżki”, „Twoje CV”. Dodać słownik nazw i przegląd tekstów na ekranach także po walidacji.

<a id="u48"></a>

#### 48. Wymuszony jasny motyw traci czytelność · P3 · M · średnia

**Gdzie i dowód.** `app/layout.tsx` · `RootLayout`, `components/MobileComponents/MobileNav.tsx` · `MobileNav`, `features/dashboard/dashboard.css`, `features/dashboard/components/progress-double-card.tsx` · `ProgressDoubleCard` (41). Po wymuszeniu jasnego motywu [logo i menu są ciemne na ciemnym tle][lighter], a [procent profilu biały na jasnym][lightDash]. Kolory pulpitu zadeklarowano głównie w `.dark`. Domyślny motyw jest ciemny, przełącznik w badanym menu jest zakomentowany.

**Problem i skutek.** To ryzyko dla zapisanej preferencji lub przyszłego udostępnienia motywu. Nie ustalono liczby osób z taką konfiguracją. **Ryzyko biznesowe** to regresja przy rozszerzeniu obsługi motywów.

**Zalecenie.** Zdefiniować komplet par tło–treść dla obu motywów i niezależną powierzchnię dokumentu. Testować zrzuty obu wariantów. Jeżeli jasny motyw jest dostępny klientom inną drogą, podnieść priorytet do P1.

<a id="u49"></a>

#### 49. Niewielki nadmiar szerokości na dwóch stronach oferty · P3 · S · średnia

**Gdzie i dowód.** `app/(marketing)/resume-creator/page.tsx` · `page` i `app/(marketing)/resume-creator/components/Features.tsx` · `Features`, `app/pricing/page.tsx` · `PricingPage`, `app/(marketing)/assistant/components/Footer.tsx` · `Footer`. W dwóch próbach [kreator przy 360 px][cvWidth] miał szerokość 363 px, [cennik przy 1024 px][priceWidth] 1027 px. W cenniku poza okno wykraczał m.in. dekoracyjny napis stopki. Udział poszczególnych dzieci w końcowych 3 px wymaga izolacji.

**Problem i skutek.** Możliwy jest niewielki ruch boczny podczas przewijania. Nie stwierdzono utraty funkcji w tych dwóch przypadkach. **Ryzyko biznesowe** jest małe i dotyczy odbioru jakości wykonania na granicach układu.

**Zalecenie.** Ograniczyć szerokość dekoracji do kontenera, sprawdzić minimalną szerokość kolumn i karuzeli. Do testów dodać porównanie szerokości dokumentu z oknem po załadowaniu fontów. Zachować celowe przewijanie wnętrza karuzeli.

<a id="ekrany"></a>

## Responsywność i kompozycja na sześciu szerokościach

Wysokość banera mierzono na pierwszym wejściu na stronę główną i po otwarciu ustawień. Wartości w dwóch środkowych kolumnach podano w px. W bazowych 218 próbkach tylko trzy dokumenty przekroczyły szerokość okna. Pomiar szerokości nie wykrywa przycięcia przez rodzica ani zasłonięcia przycisków.

| Okno CSS | Próbek | Baner | Rozwinięty | Obserwacja i decyzja |
|---|---:|---:|---:|---|
| 360 × 800 | 33 | 273 | 446 | [Ustawienia][cookie360open] zajmują ponad połowę wysokości. Rejestracja i graf wymagają naprawy. Drobne +3 px w ofercie kreatora |
| 390 × 844 | 43 | 241 | 414 | Dobra separacja [edycji][full-editor-390] i podglądu. Pasek promocji rywalizuje z wynikami, akcje planu wypadają poniżej ekranu |
| 768 × 1024 | 33 | 373 | 458 | [Baner][cookie768] rośnie mimo szerszego okna. Publiczny plan ma nadmiar 168 px. W samym grafie kontrolki są już dostępne |
| 1024 × 768 | 33 | 213 | 298 | [Edytor][cvtablet] nadal używa przełącznika edycji i podglądu. [Cennik][public-price-1024] przechodzi w trzy kolumny. Szczególnie ważna jest ograniczona wysokość |
| 1440 × 900 | 43 | 173 | 258 | [Dwukolumnowa edycja][full-editor-1440] dobrze łączy zmianę i skutek. Na liście CV ujawnia się błąd klawiatury, na profilu zbyt duża dekoracja |
| 1920 × 1080 | 33 | 153 | 238 | [Ograniczona szerokość hero][public-home-1920] pomaga utrzymać długość wiersza. [Profil][profileOK1920] nie wykorzystuje zapasu miejsca na dane i działania |

**Dodatkowe próby.** Przy 320 × 800 sprawdzono stronę główną, blog i rejestrację, a przy 800 × 360 okno cookies. Dolne paski, rzeczywiste klawiatury mobilne, powiększenie systemowe i obszary bezpieczeństwa iOS należy potwierdzić na urządzeniach. Preferowany cel dotykowy często używanych akcji to 44–48 px. Dotyczy zwłaszcza obecnych kontrolek grafu 26 × 26 px, przycisku menu pulpitu 32 × 32 px i przełącznika okresu 32 px wysokości. Te rozmiary same w sobie nie są dowodem złamania AA.

<a id="wcag"></a>

## Accessibility · WCAG 2.2 AA

**Werdykt dla badanej wersji** — istnieją odtworzone bariery sprzeczne z wymaganiami A i AA. Nie ma podstaw do deklaracji zgodności. Ocena odnosi się do [kryteriów WCAG 2.2](https://www.w3.org/TR/WCAG22/). Nie jest certyfikacją wszystkich stron i procesów.

### Wyniki automatyczne i ich ograniczenia

axe-core 4.11.1, zestawy `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, 390 i 1440 px. **69 z 86 skanów** miało co najmniej jedno zgłoszenie. Ta sama stopka lub błąd konta mogą wystąpić w wielu skanach. Skany dodatkowych dialogów, np. analizy CV, raportowano osobno. W serii podstawowej część prób profilu od 1440 px obejmuje stan awarii zależności zewnętrznej.

| Reguła | Skanów z sygnałem | Interpretacja |
|---|---:|---|
| `color-contrast` | 55 | Przykłady aktywnego tekstu w 22. Gradienty i nieaktywne elementy wymagają oceny kontekstu |
| `link-name` | 16 | Wspólny pusty link profilu, wielokrotnie wykryty |
| `target-size` | 8 | Powtarzana stopka bloga, rozmiar i sąsiedztwo linków |
| `button-name` | 8 | Między innymi akcje edytora, list i profilu |
| `aria-input-field-name` | 6 | Suwak obu kalkulatorów |
| `scrollable-region-focusable` | 4 | Ręczny test pierwszej tabeli w Chromium zakończył się pomyślnie. Pozostałe obszary wymagają sprawdzenia |
| `svg-img-alt` | 4 | Elementy wykresów. Sprawdzić dostępność równoważnych danych i usunąć zbędny odczyt dekoracji |
| `label` | 2 | Pola z treści artykułu. Sprawdzić, czy lista ma być interaktywna |

### Co potwierdzono i co pozostaje do sprawdzenia

| Kryterium | Stan dowodu | Wniosek lub test odbioru |
|---|---|---|
| 1.4.3 Kontrast tekstu | Potwierdzono, 22 | Co najmniej 4,5:1 dla zwykłego tekstu, 3:1 dla dużego. Zweryfikować również linki i małe opisy |
| 2.4.7 Widoczny fokus, 2.4.11 Fokus niezasłonięty | Potwierdzono, 21 i 27 | Niewidoczny przycisk usuwania oraz całkowicie przykryte pola. [Minimum 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) dotyczy całkowitego ukrycia. Projektowo dążyć do widoczności całej kontrolki |
| 2.1.1 Klawiatura | Potwierdzono ograniczenie badanej ścieżki, 18 | Otworzyć krok, zmienić status, zamknąć i wrócić klawiaturą. W [menu publicznym][menu390] Escape poprawnie przywrócił fokus wyzwalacza |
| 4.1.2 Nazwa, rola, wartość i 2.4.4 Cel linku | Potwierdzono brak nazw w DOM, 23 i 27 | Zebrać listę linków i kontrolek w czytniku. Powtarzające się akcje powinny identyfikować dokument |
| 2.5.8 Rozmiar celu | Pomiar i sygnał axe, 39 | [Minimum 24 × 24 CSS px](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) lub odpowiedni odstęp czy inny dopuszczalny wyjątek. W stopce brakuje również odstępu |
| 1.4.10 Dopasowanie do ekranu | Potwierdzono przepełnienie przy 320 px, 21 i 37 | Powtórzyć przy 400% w oknie 1280 px. Dwuwymiarowy graf i tabele mogą potrzebować przewijania, zwykła nawigacja i baner muszą pozostać dostępne |
| 1.3.1 Relacje i struktura, 2.4.2 Tytuł strony | Potwierdzono strukturę i powtarzalność tytułów, 40 | Zweryfikować orientację po regionach, nagłówkach i kartach. Ręcznie sprawdzić dostępność tabel, odczyt kolejności i treść wykresów |
| 2.2.2 Pauza, zatrzymanie, ukrycie | Potwierdzono działanie ruchu, 41 | Zweryfikować każdy automatyczny, nieistotny ruch trwający ponad 5 s równolegle z treścią. Brak obsługi `prefers-reduced-motion` sam nie przesądza o AA |

**Pozostałe testy manualne przed deklaracją zgodności**

1. NVDA z Firefox i Chromium oraz VoiceOver z Safari na iOS. Przejść od rejestracji przez zgody do zapisania CV. Sprawdzić nazwy i opisy błędów, porządek fokusu, komunikaty statusu i odczyt wyników. Szczególnie 1.1.1, 2.4.3, 3.3.1–3.3.3, 4.1.3.
2. Bez myszy i z pojedynczym dotknięciem wykonać zmianę kolejności sekcji CV, przesuwanie węzłów i edycję planu. Sprawdzić równoważne działanie bez przeciągania według 2.5.7, powrót z dialogów i brak pułapek klawiatury.
3. Na urządzeniach i w trybie wymuszonych kolorów sprawdzić kontrast niezbędnych granic i stanów 3:1 według 1.4.11, powiększenie tekstu 200%, odstępy 1.4.12 i orientację poziomą.
4. Sprawdzić wklejanie haseł i menedżery haseł, dostępne uwierzytelnianie 3.3.8, ponowne użycie danych 3.3.7 oraz możliwość sprawdzenia i poprawienia zakupu przed obciążeniem według 3.3.4. Wymaga to środowiska testowego dostawców.

<a id="system"></a>

## UI i Design System · kierunek zmian

Ocenę wizualną oparto na tym, jak szybko można rozpoznać wynik, główne działanie i jego konsekwencję. Poniższe parametry są propozycją do prototypu. Różnice między marketingiem, aplikacją i kartką CV mają uzasadnienie funkcjonalne.

| Element | Ocena obecnego rozwiązania | Reguła docelowa |
|---|---|---|
| Hierarchia i przestrzeń | [Oferta analizy][public-market-390] czytelnie zapowiada zarobki i trudność wejścia. W [samym raporcie][full-analysis-390] duży podkład tytułu oraz „Generuj nową” poprzedzają pierwszy konkret. [Doradca][full-assistant-390] poświęca dużą część karty numerowi i figurom | Na początku nazwa stanowiska, data i najważniejszy wniosek, potem uzasadnienie i następny krok. Ponowną płatną generację traktować jako działanie drugorzędne |
| Typografia | Poppins, Grotesk i Korbin tworzą kilka hierarchii. Najsłabsze są lekkie napisy 10–14 px z obniżoną przezroczystością | Jeden krój roboczy i odrębny krój ekspozycyjny. Prototypować tekst 16/24, interfejs 14/20, pomocniczy 13/18, sekcje 20/28, tytuł widoku 28/34. Liczby wyrównywać tablicowo. Zachować niezależną typografię CV |
| Rytm i wyrównanie | Na małych ekranach wielokrotne ramki i wewnętrzne odstępy zwężają obszar tekstu. Na dużych pusty pulpit i dekoracja profilu zajmują miejsce potrzebne do działania | Skala 4, 8, 12, 16, 24, 32, 48, 64 px. Zacząć od 16 px marginesu telefonu i 24–32 px na komputerze. Wyrównać nagłówki, karty oraz akcje do tej samej osi. Szerokie teksty ograniczyć do około 65–75 znaków w wierszu |
| Kolor i warstwy | Fiolet dobrze identyfikuje markę. Ten sam odcień z białym tekstem nie zawsze działa. Niektóre stany odcinają się tylko stopniem krycia | Zdefiniować pary dla tła strony, podniesionej powierzchni, tekstu, opisu, akcji i zagrożenia. Sprawdzać po złożeniu przezroczystości. Dla statusów dodawać słowa i ikonę |
| Ikony i przyciski | Lucide ułatwia zachowanie kierunku, ale strzałki raz rozwijają, raz nawigują, czasem robią obie rzeczy. Część nazw jest angielska, np. „Toggle Sidebar” i „Fit View” | Rozwinięcie oznaczać szewronem, przejście strzałką, akcję poleceniem. Ustalić ikony 16/20/24 px z większym obszarem dotykowym. Każda samodzielna ikona ma polską nazwę, dekoracja nie jest odczytywana |
| Formularze, karty i okna | Radix i wspólne kontrolki dają użyteczną bazę. Puste karty są równie duże jak kompletne, a kilka warstw może dzielić ekran | Jeden wzorzec pola z opisem i błędem, trzy role kart — zadanie, wynik, informacja. Jeden zarządca warstw z kolejnością, klawiaturą, przewijaniem wnętrza i przywracaniem fokusu |

### Zachowanie komponentów i mikrointerakcje

| Stan | Co zachować lub poprawić | Kryterium odbioru |
|---|---|---|
| Zwykły, hover, aktywacja | Zachować informację zwrotną. W `ArticleCard` połączenie uniesienia o 8 px i powiększenia zdjęcia odciąga wzrok od tekstu. Wybierać jeden sygnał | Cel dostępny bez najechania. Kliknięcie i dotyk dają natychmiastowy sygnał bez zmiany pozycji sąsiednich elementów |
| Fokus i wybór | Rozdzielić zaznaczenie, fokus i otwarcie. Zachować `aria-pressed` w wyborze okresu planu | Widoczny obrys na wszystkich tłach, fokus po zamknięciu wraca do widocznego wyzwalacza. Wybrany stan rozpoznawalny również bez koloru |
| Wyłączony i zajęty | Widoczna przyczyna przy akcji. Przycisk formularza zmienia etykietę na czas wysyłania | „Zapisuję…” lub „Przygotowuję PDF…”, stabilna szerokość, brak powtórnego żądania, dostępna informacja o zakończeniu |
| Ładowanie | `features/resume/components/ResumeDashboardSkeleton.tsx` · `ResumeDashboardSkeleton` i `features/roadmap/components/RoadmapDashboardSkeleton.tsx` · `RoadmapDashboardSkeleton` odwzorowują nagłówek i karty, mają `aria-busy` i status. Podobny wzorzec ma `AssistantSkeleton` | Przy wolnym odczycie widoczny kontekst i geometrycznie zbliżony szkielet. Po krótkim odczycie brak migania pełnoekranowego wskaźnika |
| Brak danych, błąd i powtórzenie | Wzorzec listy powinien rozróżniać „Nie masz jeszcze CV” i „Nie udało się pobrać Twoich CV” | Pierwszy stan oferuje utworzenie, drugi ponowienie odczytu. Wypełniony formularz pozostaje nienaruszony |
| Sukces i działania nieodwracalne | Zachować [wyjaśnienie osobnej kopii][tailor] i potwierdzanie usunięcia. Poprawić prawdziwość stanów 01, 02, 15 i 35 | Wynik odpowiada reakcji usługi. Informacja krytyczna pozostaje w kontekście zadania, także po zniknięciu powiadomienia |

### Proponowane teksty interfejsu

| Kontekst | Proponowany tekst | Działanie |
|---|---|---|
| Pierwszy pulpit | „Masz już ofertę pracy? Przygotuj pod nią CV lub zacznij od pustego dokumentu.” | „Utwórz CV” |
| Zapis po utracie sieci | „Nie udało się zapisać ostatnich zmian. Pozostań w edytorze i spróbuj ponownie.” | „Ponów zapis” |
| Brak stanowiska w audycie | „Dodaj stanowisko, żeby sprawdzić dopasowanie CV.” | „Ustaw stanowisko” |
| Odczyt analizy nie powiódł się | „Nie udało się pobrać ostatniej analizy. Ponowienie odczytu jest bezpłatne.” | „Spróbuj ponownie” |
| Konto Free bez środków | „Dopasowanie kosztuje 20 tokenów. Masz 0. Możesz nadal edytować CV bez opłat.” | „Zobacz opcje” i „Wróć do edycji” |
| Wysłanie linku | „Jeśli konto istnieje, otrzymasz e-mail z linkiem do zmiany hasła.” | „Wyślij ponownie” po upływie czasu |
| Błąd 404 | „Nie znaleźliśmy tej strony. Link mógł się zmienić.” | „Wróć do pulpitu” lub „Strona główna” zależnie od sesji |

### Postrzegana wydajność i stabilność

Poniżej pojedyncze próbki z Performance Resource Timing w oknie 390 × 844, bez interakcji. Suma `transferSize` lokalnych zasobów podrzędnych w KiB, zaokrąglona w dół. Przybliżony transfer JS obejmuje nazwy zasobów zawierające `.js`, co może uwzględniać też pliki JSON. Brak dokumentu głównego, odcięte zasoby zewnętrzne i moment odczytu ograniczają porównywalność. Test nie symulował wolnego procesora ani sieci.

| Widok | Wpisy zasobów | Transfer KiB | W tym JS KiB | Co sprawdzić najpierw |
|---|---:|---:|---:|---|
| Strona główna | 77 | 5594 | 354 | Pobieranie wielu przykładów przed wybraniem zakładki |
| Start kampanii | 64 | 2412 | 356 | Film o transferze ok. 1,77 MB |
| Blog | 81 | 935 | 378 | Rozmiary ilustracji, zachować pobieranie indeksu po pierwszym wpisie |
| Rejestracja | 60 | 1023 | 852 | Kod ukrytej sceny i koszt uruchomienia formularza |
| Pusty pulpit | 65 | 661 | 476 | Kolejność odpowiedzi i odizolowanie kart |
| Profil pusty | 74 | 1833 | 1553 | Importy 3D i koszt parsowania. W próbie kontrolnej przy 1440 px odnotowano 1556 KiB JS |
| Edytor CV | 46 | 601 | 429 | Błąd renderowania serwerowego i czas do edycji po otwarciu |
| Plan rozwoju | 57 | 715 | 441 | Czas dopasowania grafu i ustawienia kontrolek po zmianie wysokości nagłówka |

**Wniosek.** Proporcje plakatów i odtwarzanie układu kart przez szkielety zmniejszają ryzyko przesunięć. Cennik zaczyna od domyślnej próby, po czym dopasowuje ofertę do konta. Należy zmierzyć, czy zmiana ceny, opisu i przycisku przesuwa cel w trakcie kliknięcia. Brak terenowych wyników LCP, INP i CLS. Do regresji porównywać medianę powtarzanych pomiarów laboratoryjnych przy tej samej sieci i urządzeniu, a dla ruchu rzeczywistego 75. percentyl osobno dla telefonu i komputera. Dodatkowo mierzyć czas do pierwszego edytowalnego pola i potwierdzenia zapisu.

<a id="heurystyki"></a>

## Przegląd według 10 heurystyk Nielsena

Zastosowano [dziesięć heurystyk użyteczności Nielsen Norman Group](https://www.nngroup.com/articles/ten-usability-heuristics/) jako ramę oceny. Numery odsyłają do ustaleń, dzięki czemu ten sam problem nie trafia ponownie do sumy priorytetów.

| Heurystyka | Ocena i przykład | Ustalenia |
|---|---|---|
| 1. Widoczność stanu systemu | Słaba. Widać status CV, lecz zmiana może nie wyjść z edytora. Sukces płatności i terminal wyprzedzają potwierdzenie | 01, 15, 35 |
| 2. Zgodność z językiem użytkownika | Częściowa. „Na rękę” jest jasne, „Tokeny”, „Roadmap” i terminal wymagają tłumaczenia na efekt zadania | 09, 14, 30, 35 |
| 3. Kontrola i swoboda | Częściowa. Użytkownik może zachować oryginał CV i zamknąć menu. Ukryte akcje zgód oraz brak trwałego zapisu ograniczają kontrolę | 02, 03, 27 |
| 4. Spójność i standardy | Nierówna. Zmieniają się nazwy modułów, język i zachowanie przycisków | 30, 43, 44 |
| 5. Zapobieganie błędom | Słabe. Jest potwierdzenie usuwania, ale system przyjmuje błędne kwoty i proponuje niedozwolone pliki | 09, 12, 24 |
| 6. Rozpoznawanie zamiast przypominania | Słabe. Użytkownik musi odtworzyć ofertę, wybrany okres i treść rekomendacji przy zmianie ekranu | 13, 16, 32 |
| 7. Elastyczność i efektywność | Częściowa. Import i podgląd obok formularza skracają pracę, pełny profil i ponowne logowanie ją wydłużają | 04, 24, 25 |
| 8. Estetyka i minimalizm | Częściowa. Kampania ma czytelny cel, ale puste statystyki, cudza wizytówka i nieczynny zapis zajmują ważną przestrzeń | 05, 10, 45 |
| 9. Rozpoznanie i naprawa błędów | Słaba. Usługa czasem przedstawia awarię jako brak treści albo usuwa informację o przyczynie | 07, 08, 17 |
| 10. Pomoc i dokumentacja | Częściowa. Cennik zawiera koszty, audyt wyjaśnia ograniczenia. Pomoc pojawia się zbyt daleko od decyzji lub pola | 14, 29, 32, 46 |

<a id="plan"></a>

## Quick Wins

Zmiany o małym zakresie, uporządkowane według skutku dla zadania. Można je wykonywać równolegle z usuwaniem P0. Same nie rozwiązują problemów trwałości i zgód.

| Kolejność | Zmiana | Ustalenie | Prosty test odbioru |
|---:|---|---|---|
| 1 | Poprawić link kreatora u doradcy | 06 | Konto bez profilu dochodzi bezpośrednio do listy CV |
| 2 | Wycofać demonstracyjną wizytówkę z profilu | 10 | Profil otwiera się także bez modelu i WebGL |
| 3 | Ograniczyć import do rzeczywiście obsługiwanych plików | 12 | DOCX i za duży PDF dostają konkretny komunikat przed wysłaniem |
| 4 | Ujawnić przycisk usuwania na fokusie i nadać mu nazwę | 27 | Tab, Enter i Escape pozostawiają widoczny punkt odniesienia |
| 5 | Ujednolicić obsługę przyczyny resetu | 17 | Niepoprawny link pozwala od razu poprosić o nowy |
| 6 | Przesunąć warunki przed wysłanie i spolszczyć błędy | 24, 44 | Formularz można zrozumieć przed pierwszą próbą wysłania |
| 7 | Naprawić minimalną szerokość diagramu i siatki bloga | 20, 37 | Menu mieści się przy 768 px, lista przy 320 px |
| 8 | Wycofać nieudokumentowane gwarancje, symulowany sukces i pozorny zapis newslettera | 26, 35, 45 | Każdy komunikat da się powiązać z dostępną akcją lub zweryfikowanym wynikiem |

## Roadmapa redesignu

| Etap | Zakres i kolejność | Odpowiedzialność | Warunek zakończenia |
|---|---|---|---|
| **1. Problemy krytyczne** | 01–03. Najpierw zabezpieczyć wyjście z CV i rozdzielić warstwy zgód. Wstrzymać mylącą akcję notatek do czasu zapewnienia trwałości. Następnie usunąć problemy 07, 09–11, 15, 21, 27 | Frontend, backend, QA, projektant interakcji. Przy zgodach także właściciel procesu | Zapis przetrwa wyjście i ponowne otwarcie na trwałym API. Użytkownik może odzyskać dane po błędzie. Nigdy nie działają dwie nakładające się decyzje. Brak sukcesu bez potwierdzenia |
| **2. Optymalizacja użyteczności** | 04–06, 08, 12–14, 16–20, 22–25, 30–33. Uzgodnić minimalny profil, powroty po logowaniu i stany usługi. Następnie spiąć ofertę, koszt, edycję i powrót z oceny. Usunąć bariery klawiatury, nazw, kontrastu i widoczności | Product design, frontend, backend, QA dostępności | Cztery zadania testowe poniżej dają się zakończyć na telefonie i komputerze, także klawiaturą. Dostępny bezpłatny odczyt po każdym błędzie usługi |
| **3. UI i spójność** | 26, 28–29, 34–37, 39–41, 43–48. Najpierw wspólny słownik i role komponentów, potem cennik, wyniki, puste stany i wyjątki. Lokalne poprawki z Quick Wins wdrożyć wcześniej | Projektant systemu, projektant treści, frontend, właściciel oferty | Udokumentowana macierz stanów, brak nieoznaczonych akcji. Przegląd sześciu szerokości, obu motywów i ograniczenia ruchu. Powtórzenie testów WCAG |
| **4. Dopracowanie produktu** | 38, 42, 49. Dostroić wyszukiwarkę, media i szerokości. Zbadać warianty pierwszego kroku, prezentacji ceny oraz powrotów do zapisanej pracy | Produkt, analityka, frontend, QA | Wyniki eksperymentów mają punkt odniesienia i kontrolę skutków ubocznych. Przegląd rzeczywistych urządzeń i regresji po wdrożeniu |

**Kolejność decyzji do akceptacji.** Najpierw ustalić kontrakt trwałego zapisu CV i elementów planu oraz kolejność zgód. Następnie zatwierdzić dwa wejścia na pulpicie, minimalny zestaw danych profilu i miejsce prezentacji kosztu. Dopiero na tej podstawie zatwierdzić wzorce kart, okien i tekstów. Usuwanie potwierdzonych barier dostępności oraz błędów danych nie wymaga czekania na eksperyment konwersji.

### Scenariusze akceptacyjne do badań z użytkownikami

1. **„Masz ogłoszenie i chcesz dziś wysłać CV”.** Zaczynając bez konta, wybierz bezpłatną drogę, wprowadź doświadczenie, wróć od razu do listy, otwórz dokument i uzyskaj plik. Sprawdzić zapamiętaną treść, samodzielność i zrozumienie kosztu.
2. **„Rozważasz zmianę zawodu”.** Ustal, po co serwis prosi o dane, uzyskaj rekomendację testową, przejdź do wybranej oferty i zobacz ją w kreatorze. Zmierzyć liczbę powtórnie wpisanych informacji oraz miejsca wymagające podpowiedzi.
3. **„Wracasz do nauki po tygodniu”.** Otwórz krok planu, dodaj notatkę, zmień status i odszukaj zapis po ponownym wejściu. Powtórzyć na ekranie dotykowym i samą klawiaturą.
4. **„Chcesz jednorazowo dopasować CV”.** Porównaj pakiet i subskrypcję, podaj dzisiejszy koszt oraz kolejny termin obciążenia. Zmień decyzję, przejdź przez testowe anulowanie i wróć do pracy bez utraty treści.

### CRO i pomiar skuteczności

W każdej próbie rozdzielić użytkowników nowych i powracających, źródło wejścia, urządzenie oraz uprawnienia konta. Ustalić okres obserwacji i wymagany rozmiar próby na podstawie ruchu bazowego. Nie stosować testów A/B do pozostawiania grupie kontrolnej błędów zapisu, obliczeń lub dostępności.

| Hipoteza do zbadania | Miara główna z mianownikiem | Kontrola skutków ubocznych |
|---|---|---|
| Powrót do właściwego narzędzia ułatwi start | Nowe konta z pierwszym zapisanym CV w ciągu 24 h / nowe konta z wejścia CV | Błędy zapisu, niechciane puste dokumenty, skuteczność logowania powracających |
| Pokazanie kosztu przed formularzem ograniczy straconą pracę | Zakończone dopasowania / osoby rozpoczynające ścieżkę dopasowania | Rezygnacje po wpisaniu ogłoszenia, reklamacje, przejścia do bezpłatnej edycji |
| Konkretna akcja z audytu ułatwi zastosowanie wskazówki | Dokumenty z zapisaną zmianą wskazanej sekcji / dokumenty z wyświetloną sugestią dla tej sekcji | Cofnięcia zmian, błędy zapisu, niezamierzone ponowne analizy |
| Proste porównanie cen ułatwi świadomy wybór | Zweryfikowane zakupy / unikalne konta oglądające ofertę danego wariantu | Anulowania, zwroty, zrozumienie odnowienia, zmiana okresu po logowaniu |
| Lista kroków zwiększy użyteczność planu | Plany z pierwszym ukończonym krokiem w 7 dni / utworzone plany | Powroty po tygodniu, znikające notatki, czas do otwarcia szczegółów |

Mierzyć zdarzenia po potwierdzonym wyniku, rozróżniając intencję, wysłanie żądania, sukces i błąd. W analityce wystarczą typ narzędzia, wariant, stan i czas. Nie rejestrować swobodnej treści CV, notatek, kwot wynagrodzeń, adresów e-mail ani tekstu ogłoszeń. Uwzględnić preferencje pomiarowe i opisać ich wpływ na reprezentatywność. Nie prognozuję procentowego wzrostu konwersji.

<a id="wizja"></a>

## Wizja docelowa

Osoba z ogłoszeniem widzi przykład dopasowanego CV, dowiaduje się, co może zrobić bezpłatnie, i po rejestracji trafia do właściwego narzędzia. Może wybrać istniejący dokument, zobaczyć koszt dopasowania i zachować oryginał. Po zmianie imienia wie, czy dokument jest już bezpiecznie zapisany. Jeśli połączenie zostanie przerwane, ma możliwość odzyskania tekstu. Z oceny przechodzi wprost do pola, a po poprawce wraca do wskazówki.

Osoba szukająca kierunku zaczyna od krótkiego profilu. Przy każdej rekomendacji widzi uzasadnienie, ograniczenia i następny krok. Te same informacje o stanowisku towarzyszą jej w analizie rynku, planie oraz ofercie. Na telefonie może pracować z prostą listą. Na dużym ekranie graf pomaga zobaczyć zależności. Po ponownym wejściu oba widoki pokazują tę samą, zachowaną pracę.

Vocare pozostaje rozpoznawalne dzięki ciemnemu tłu, typografii i fioletowym akcentom. Największą wagę wizualną zyskują dokument użytkownika, wybrana ścieżka i najbliższa czynność. Jakość produktu będzie najłatwiej ocenić w chwili awarii, po powrocie z płatności i przy ponownym otwarciu wczorajszego CV. W każdym z tych momentów stan pracy, koszt i możliwe działania powinny być oczywiste.

---

**Materiał dowodowy.** [Tabela wszystkich 218 próbek](reports/ux-audit-2026-12-15/pomiary.csv) i odnośniki do 104 zrzutów w treści dotyczą tej samej rewizji. Dane kont, dokumentów, raportów i transakcji pochodzą ze scenariuszy testowych. Zmiany w aplikacji pozostają do akceptacji.

<a id="postep-2026-12-16"></a>

## Postęp prac · 16 grudnia 2026

Zmiany są w lokalnej wersji aplikacji. Pierwotna ocena 49/100 pozostaje punktem odniesienia do kolejnego audytu.

| Ustalenia | Co zmieniło się dla użytkownika |
|---|---|
| 01–03, 11, 21 | Edytor chroni zmiany przy wyjściu i pozwala ponowić zapis. Notatki planu zapisują się przez API. Obowiązkowe zgody i preferencje cookies pojawiają się osobno. |
| 04–08, 24 | Po logowaniu użytkownik wraca do wybranego narzędzia. [Rejestracja](reports/ux-regression-2026-12-16/signup-focus-light.jpg) pokazuje warunki przed wysłaniem. [Nowy pulpit](reports/ux-regression-2026-12-16/p1-dashempty360.jpg) prowadzi do CV lub wyboru zawodu. Można ponowić odczyt danych bez ponownego zlecania analizy AI. Historia płatności ładuje się osobno. |
| 09, 10, 12 | [Kalkulator](reports/ux-regression-2026-12-16/p1-salary360.jpg) rozpoznaje polski zapis kwoty z groszami. Profil działa bez WebGL. Import sprawdza typ i rozmiar PDF przed wysłaniem, z limitem 2 MiB. |
| 13–14 | [Kreator](reports/ux-regression-2026-12-16/p1-cv-start.jpg) pokazuje koszt i saldo przed wpisaniem opisu. [Przejście z ogłoszenia](reports/ux-regression-2026-12-16/offer-copy.jpg) uzupełnia stanowisko, opis i źródło. Można wybrać profil lub kopię CV. Tuż przed generowaniem aplikacja ponownie sprawdza dostępność oferty. |
| 15–16 | [Potwierdzenie zakupu](reports/ux-regression-2026-12-16/billing-tokens.jpg) wymaga sprawdzenia sesji na serwerze. [Wybór kwartału](reports/ux-regression-2026-12-16/quarter-guest.jpg) przechodzi przez logowanie. Użytkownik potwierdza warunki po sprawdzeniu uprawnień konta. |
| 17 | [Nieprawidłowy lub wygasły link](reports/ux-regression-2026-12-16/reset-link.jpg) pozwala od razu poprosić o nowy. Przy awarii można ponowić weryfikację. Po zmianie hasła ekran logowania potwierdza wynik. Klient API nie zapisuje treści żądań ani parametrów linku w swoich logach. |
| 18–19 | Na ekranach węższych niż 640 px plan z krokami otwiera się jako [lista](reports/ux-regression-2026-12-16/plan-lista.jpg). Na mapie kliknięcie, Enter i spacja otwierają [szczegóły](reports/ux-regression-2026-12-16/plan-krok.jpg). Po zamknięciu fokus wraca do kroku. Lista pozwala zamienić miejscami sąsiednie kroki tego samego etapu z tym samym krokiem nadrzędnym. Stan i kolejność są wspólne dla obu widoków. [Sterowanie po obrocie ekranu](reports/ux-regression-2026-12-16/plan-poziomo.jpg). |
| 20, 22–23, 27 | [Menu mobilne](reports/ux-regression-2026-12-16/menu-telefon.jpg) mieści się na telefonie i tablecie, ma widoczny przycisk zamykania i oddaje fokus po zamknięciu. Przy usuwaniu CV klawiaturą widać fokus i nazwę dokumentu. Poprawiono kontrast i nazwy kontrolek na sprawdzonych ekranach. Na 16 grudnia do sprawdzenia pozostawały pozostałe moduły. |
| 25 | Formularz zaczyna się od [celu zawodowego](reports/ux-regression-2026-12-16/profil-cel.jpg) i doświadczenia. Wymaga imienia, nazwiska i kraju. Można pominąć typ osobowości, adres i telefon. [Kontakt](reports/ux-regression-2026-12-16/profil-kontakt.jpg) obsługuje zagraniczne numery. Szkic zachowuje krok i wartości w pamięci otwartego panelu. Odświeżenie strony lub wyjście z panelu usuwa szkic. |
| 26 | Na stronie głównej i czterech stronach narzędzi zamiast statystyk skuteczności bez źródła widać [funkcje produktu](reports/ux-regression-2026-12-16/oferta-glowna.jpg). [Kreator CV](reports/ux-regression-2026-12-16/oferta-cv.jpg) prosi o treść ogłoszenia i pokazuje przykład doprecyzowania doświadczenia. Usunięto gwarancję przejścia przez wszystkie systemy ATS. |

**Weryfikacja lokalna.** Wszystkie testy zakończyły się powodzeniem (597 na frontendzie i 834 na backendzie). Sprawdzanie typów i kompilacja produkcyjna również się powiodły. Scenariusze w Chromium i kontrole axe-core korzystały z symulowanego API. Zrzuty przedstawiają fikcyjne konta i transakcje. Środowisko testowe nie wykonywało rzeczywistych płatności, logowania Google ani płatnych operacji AI. Cennik korzysta z cen skonfigurowanych w aplikacji oraz uprawnień i rabatów pobranych z API.

**Ostatnia seria regresji.** W Chromium przeszły 33 scenariusze. Obejmowały między innymi obsługę klawiaturą, przeciąganie, zmianę orientacji telefonu, odtworzenie szkicu i ponowienie zapisu po błędzie. W próbie równoległej jeden test przekroczył limit czasu po weryfikacji linku. W końcowej serii na osobnych sesjach ponowienie weryfikacji i zmiana hasła powiodły się pięć razy z rzędu. W 22 kontrolach wybranych ekranów i stanów axe-core nie zgłosił naruszeń w badanym zakresie. Pełna ocena dostępności nadal wymaga testów ręcznych.

**Przed wydaniem.** Dalsze wyniki kontroli dostępności opisano w [aktualizacji z 17 grudnia](#postep-2026-12-17). W środowisku testowym z właściwym API trzeba zweryfikować dostarczenie wiadomości resetującej, zapis profilu bez opcjonalnych pól, jednoczesną edycję planu w dwóch sesjach oraz zapis notatek po zastosowaniu migracji `20261215200644_AddRoadmapNotes`.

<a id="postep-2026-12-17"></a>

## Postęp prac · 17 grudnia 2026

| Ustalenia | Co zmieniło się dla użytkownika |
|---|---|
| 22–23 | Poprawiono kontrast, nazwy przycisków i wskaźników oraz obsługę klawiaturą w obu motywach. W edytorze można zmieniać kolejność sekcji przyciskami. [Usunięcie planu](reports/ux-regression-2026-12-17/usun-plan.jpg) ma własny przycisk i wymaga potwierdzenia. |
| 28–30 | Na [stronie głównej](reports/ux-regression-2026-12-17/strona-glowna.jpg) przycisk „Zobacz przykład” przenosi fokus do [prezentacji produktu](reports/ux-regression-2026-12-17/przyklad.jpg). [Menu po zalogowaniu](reports/ux-regression-2026-12-17/menu-zalogowany.jpg) pozwala wrócić do pulpitu. [Porównanie na telefonie](reports/ux-regression-2026-12-17/porownanie.jpg) pokazuje trzy warianty, warunki odnowienia i [aktualne rabaty](reports/ux-regression-2026-12-17/ceny-promocja.jpg). |
| 31 | Osoby bez wybranego kierunku dostają [instrukcję rozpoczęcia planu](reports/ux-regression-2026-12-17/plan-kierunek.jpg). Przy [błędzie odczytu](reports/ux-regression-2026-12-17/plan-blad.jpg) można ponowić próbę. |
| 32 | W analizie CV widać datę i stanowisko z czasu oceny, jeśli są dostępne. Wskazówki prowadzą do [pola celu](reports/ux-regression-2026-12-17/cv-cel.jpg) lub odpowiedniej sekcji. [Po powrocie](reports/ux-regression-2026-12-17/cv-powrot.jpg) użytkownik zachowuje miejsce. |
| 33 | [Drukuj lub zapisz PDF](reports/ux-regression-2026-12-17/druk-cv.jpg) wyjaśnia działanie okna drukowania. Analityka mierzy żądanie druku i błędy. Przeglądarka nie potwierdza zapisu pliku. W [trzystronicowym przykładzie A4](reports/ux-regression-2026-12-17/cv-testowe-a4.pdf) sprawdzono tekst, polskie znaki, ostatni wpis i działanie odnośnika. |
| 34 | [Raport rynku](reports/ux-regression-2026-12-17/rynek-data.jpg) rozróżnia daty analizy i eksportu. Starsze analizy korzystają z najwcześniejszego dostępnego znacznika zapisu sekcji lub pokazują [brak daty](reports/ux-regression-2026-12-17/rynek-bez-daty.jpg). Na małym ekranie od razu widać [tabele](reports/ux-regression-2026-12-17/rynek-tabela.jpg). Na dużym można je otworzyć klawiaturą pod wykresami. W [przykładowym PDF](reports/ux-regression-2026-12-17/analiza-rynku.pdf) można wyszukiwać i kopiować tekst. Po awarii eksportu jest jeden komunikat, a ponowienie korzysta z tego samego raportu bez wywołania AI. |
| 35 | [Stan oczekiwania](reports/ux-regression-2026-12-17/oczekiwanie.jpg) trwa do odpowiedzi serwera. Po jednym potwierdzeniu wykonano jedno żądanie. Po 11 sekundach testowy serwer zwrócił 503 i pojawił się [komunikat o błędzie](reports/ux-regression-2026-12-17/blad-analizy.jpg). |
| 36–39, 45 | [Lista artykułów przy 320 px](reports/ux-regression-2026-12-17/blog-320.jpg) mieści się na ekranie. Promocja pozostaje w treści strony. Wyszukiwarka obsługuje literówki i pokazuje [brak wyników](reports/ux-regression-2026-12-17/brak-wynikow.jpg) dla losowych znaków. [Szerokie tabele](reports/ux-regression-2026-12-17/tabela.jpg) można przewijać klawiaturą. Usunięto niedziałające zapisy na newsletter z obu używanych stopek. |
| 40 | Tytuły kart rozróżniają zadania, a nagłówki wskazują bieżący ekran. [Przejdź do treści](reports/ux-regression-2026-12-17/pomin-menu.jpg) pozwala ominąć menu klawiaturą. Kopia CV służąca do pomiaru stron jest wyłączona z nawigacji. Tytuły i główny obszar treści sprawdzono na 26 ekranach w dwóch szerokościach. |
| 41–42 | [Logowanie](reports/ux-regression-2026-12-17/logowanie.jpg) ma nieruchomy logotyp. Na telefonie i przy ograniczeniu ruchu pomijamy scenę 3D. [Film na stronie kampanii](reports/ux-regression-2026-12-17/film.jpg) uruchamia użytkownik. Przy otwarciu strony głównej w 390 i 1440 px nie było żądań MP4. Po przewinięciu do prezentacji przeglądarka pobierała tylko aktywny przykład. Przy ograniczeniu ruchu pozostawał obraz. |
| 43 | Przyciski korzystają ze wspólnych stylów fokusu i stanu niedostępnego. [Doradca kariery](reports/ux-regression-2026-12-17/doradca.jpg) od razu pokazuje polecane stanowisko i kolejne kroki. Można przejść do planu lub rozwinąć [oferty ze wskazaniem źródła](reports/ux-regression-2026-12-17/oferta.jpg). Wynik procentowy opisuje dopasowanie profilu według AI. |
| 44 | Po poprawkach odzyskiwania hasła i strony 404 ujednolicono również komunikat o [przerwie w płatnościach](reports/ux-regression-2026-12-17/przerwa.jpg). Pozwala ponownie otworzyć cennik lub wrócić do pulpitu. Tryb przerwy pozostał wyłączony. |
| 46 | Regulamin, dwie wersje archiwalne i polityka prywatności mają [rozwijany spis treści](reports/ux-regression-2026-12-17/spis.jpg), bezpośrednie odnośniki do paragrafów i powrót do spisu. Zachowano treść dokumentów i mechanizm zgód. W preferencjach link „Strona główna” wskazuje miejsce docelowe. |
| 47 | Poprawiono pisownię i nazwy działań, m.in. „Poznaj możliwości”, „Adres”, „Odśwież ścieżki” i „Twoje CV”. Wskazówka w kreatorze uwzględnia też układ jednokolumnowy na telefonie. |
| 48 | W jasnym motywie poprawiono czytelność logo, menu i wskaźników postępu. Na wąskiej karcie widać [osiem pełnych nazw cech i wyników procentowych](reports/ux-regression-2026-12-17/atrybuty.jpg). Od 540 px szerokości karty pojawia się [wykres radarowy](reports/ux-regression-2026-12-17/wykres.jpg), a lista wartości pozostaje dostępna dla czytników ekranu. |
| 49 | [Strona kreatora przy 360 px](reports/ux-regression-2026-12-17/kreator-360.jpg) i [cennik przy 1024 px](reports/ux-regression-2026-12-17/cennik-1024.jpg) mieszczą się w oknie. W cenniku szerokość zwiększała obrócona dekoracja. Obie strony sprawdzono przy 320, 360, 390, 768, 1024 i 1440 px. |

**Weryfikacja lokalna.** Przeszło 640 testów frontendu i 835 testów backendu. Powiodły się też sprawdzanie typów i kompilacja produkcyjna. W kolejnych seriach w Chromium przeszło [216 prób z symulowanym API](reports/ux-regression-2026-12-17/scenariusze.csv). Zestawienie obejmuje różne szerokości, motywy i powtórzenia tej samej ścieżki. Użyto fikcyjnych danych, bez obciążeń płatniczych ani wywołań usług AI.

**Eksport.** Przykładowy PDF powstał w Chromium z dokumentu CV przygotowanego do druku. Osobno sprawdzono pobranie raportu rynku przy 320, 390, 768 i 1440 px, tekst, polskie znaki i rozmiar stron A4. Tabele HTML zawierają dane wykresów. Zgodność plików z PDF/UA nie była badana.

**Dostępność.** W [162 kontrolach axe-core](reports/ux-regression-2026-12-17/axe.csv) automat nie wykrył naruszeń. W 141 z nich pozostawił co najmniej jedną regułę do ręcznej oceny, m.in. kontrast. Ostatnia kolumna pliku wskazuje te reguły dla każdego widoku. Przed wydaniem pozostają próby z czytnikiem ekranu, na rzeczywistym telefonie, z systemowym oknem drukowania i z docelowym API.

[articleTable]: reports/ux-audit-2026-12-15/articleTable.jpg
[assistant404]: reports/ux-audit-2026-12-15/assistant404.jpg
[assistantStable]: reports/ux-audit-2026-12-15/assistantStable.jpg
[audit]: reports/ux-audit-2026-12-15/audit.jpg
[auditJump]: reports/ux-audit-2026-12-15/auditJump.jpg
[banner320]: reports/ux-audit-2026-12-15/banner320.jpg
[blog320]: reports/ux-audit-2026-12-15/blog320.jpg
[blogFooter]: reports/ux-audit-2026-12-15/blogFooter.jpg
[blogIrrelevant]: reports/ux-audit-2026-12-15/blogIrrelevant.jpg
[blogNoResults]: reports/ux-audit-2026-12-15/blogNoResults.jpg
[consentError]: reports/ux-audit-2026-12-15/consentError.jpg
[cookie360landscape]: reports/ux-audit-2026-12-15/cookie360landscape.jpg
[cookie360open]: reports/ux-audit-2026-12-15/cookie360open.jpg
[cookie768]: reports/ux-audit-2026-12-15/cookie768.jpg
[cost]: reports/ux-audit-2026-12-15/cost.jpg
[costCV]: reports/ux-audit-2026-12-15/costCV.jpg
[create]: reports/ux-audit-2026-12-15/create.jpg
[cvWidth]: reports/ux-audit-2026-12-15/cvWidth.jpg
[cvtablet]: reports/ux-audit-2026-12-15/cvtablet.jpg
[deadline]: reports/ux-audit-2026-12-15/deadline.jpg
[delConfirm]: reports/ux-audit-2026-12-15/delConfirm.jpg
[empty-dash-390]: reports/ux-audit-2026-12-15/empty-dash-390.jpg
[empty-graph-360]: reports/ux-audit-2026-12-15/empty-graph-360.jpg
[empty-graph-390]: reports/ux-audit-2026-12-15/empty-graph-390.jpg
[empty-graph-768]: reports/ux-audit-2026-12-15/empty-graph-768.jpg
[failureCv]: reports/ux-audit-2026-12-15/failureCv.jpg
[failureList]: reports/ux-audit-2026-12-15/failureList.jpg
[failureMarket]: reports/ux-audit-2026-12-15/failureMarket.jpg
[failureRec]: reports/ux-audit-2026-12-15/failureRec.jpg
[firstCV]: reports/ux-audit-2026-12-15/firstCV.jpg
[focus360]: reports/ux-audit-2026-12-15/focus360.jpg
[forgot]: reports/ux-audit-2026-12-15/forgot.jpg
[fromQuarter]: reports/ux-audit-2026-12-15/fromQuarter.jpg
[full-analysis-1440]: reports/ux-audit-2026-12-15/full-analysis-1440.jpg
[full-analysis-390]: reports/ux-audit-2026-12-15/full-analysis-390.jpg
[full-assistant-1440]: reports/ux-audit-2026-12-15/full-assistant-1440.jpg
[full-assistant-390]: reports/ux-audit-2026-12-15/full-assistant-390.jpg
[full-dash-1440]: reports/ux-audit-2026-12-15/full-dash-1440.jpg
[full-editor-1440]: reports/ux-audit-2026-12-15/full-editor-1440.jpg
[full-editor-390]: reports/ux-audit-2026-12-15/full-editor-390.jpg
[full-roads-1440]: reports/ux-audit-2026-12-15/full-roads-1440.jpg
[graphKeys390]: reports/ux-audit-2026-12-15/graphKeys390.jpg
[graphKeys390again]: reports/ux-audit-2026-12-15/graphKeys390again.jpg
[hiddenDelete]: reports/ux-audit-2026-12-15/hiddenDelete.jpg
[homeExample]: reports/ux-audit-2026-12-15/homeExample.jpg
[homeFooter]: reports/ux-audit-2026-12-15/homeFooter.jpg
[homeMore]: reports/ux-audit-2026-12-15/homeMore.jpg
[inputTab]: reports/ux-audit-2026-12-15/inputTab.jpg
[invalid]: reports/ux-audit-2026-12-15/invalid.jpg
[jobOffer]: reports/ux-audit-2026-12-15/jobOffer.jpg
[jobPath]: reports/ux-audit-2026-12-15/jobPath.jpg
[landing]: reports/ux-audit-2026-12-15/landing.jpg
[legalBanner]: reports/ux-audit-2026-12-15/legalBanner.jpg
[legalClick]: reports/ux-audit-2026-12-15/legalClick.jpg
[lightDash]: reports/ux-audit-2026-12-15/lightDash.jpg
[lighter]: reports/ux-audit-2026-12-15/lighter.jpg
[loggedIn]: reports/ux-audit-2026-12-15/loggedIn.jpg
[loginRedirect]: reports/ux-audit-2026-12-15/loginRedirect.jpg
[loginSession]: reports/ux-audit-2026-12-15/loginSession.jpg
[menu390]: reports/ux-audit-2026-12-15/menu390.jpg
[noteForm]: reports/ux-audit-2026-12-15/noteForm.jpg
[noteReload]: reports/ux-audit-2026-12-15/noteReload.jpg
[noteSaved]: reports/ux-audit-2026-12-15/noteSaved.jpg
[payCancel]: reports/ux-audit-2026-12-15/payCancel.jpg
[paySuccess]: reports/ux-audit-2026-12-15/paySuccess.jpg
[paymentFail]: reports/ux-audit-2026-12-15/paymentFail.jpg
[prefs]: reports/ux-audit-2026-12-15/prefs.jpg
[preview]: reports/ux-audit-2026-12-15/preview.jpg
[priceReal]: reports/ux-audit-2026-12-15/priceReal.jpg
[priceWidth]: reports/ux-audit-2026-12-15/priceWidth.jpg
[pricingBack]: reports/ux-audit-2026-12-15/pricingBack.jpg
[profileMissing]: reports/ux-audit-2026-12-15/profileMissing.jpg
[profileOK1440]: reports/ux-audit-2026-12-15/profileOK1440.jpg
[profileOK1920]: reports/ux-audit-2026-12-15/profileOK1920.jpg
[promo]: reports/ux-audit-2026-12-15/promo.jpg
[public-advisor-390]: reports/ux-audit-2026-12-15/public-advisor-390.jpg
[public-blog-390]: reports/ux-audit-2026-12-15/public-blog-390.jpg
[public-cv-390]: reports/ux-audit-2026-12-15/public-cv-390.jpg
[public-home-1440]: reports/ux-audit-2026-12-15/public-home-1440.jpg
[public-home-1920]: reports/ux-audit-2026-12-15/public-home-1920.jpg
[public-home-390]: reports/ux-audit-2026-12-15/public-home-390.jpg
[public-maint-390]: reports/ux-audit-2026-12-15/public-maint-390.jpg
[public-market-390]: reports/ux-audit-2026-12-15/public-market-390.jpg
[public-oops-390]: reports/ux-audit-2026-12-15/public-oops-390.jpg
[public-price-1024]: reports/ux-audit-2026-12-15/public-price-1024.jpg
[public-price-390]: reports/ux-audit-2026-12-15/public-price-390.jpg
[public-privacy-390]: reports/ux-audit-2026-12-15/public-privacy-390.jpg
[public-reset-390]: reports/ux-audit-2026-12-15/public-reset-390.jpg
[public-start-390]: reports/ux-audit-2026-12-15/public-start-390.jpg
[public-terms-390]: reports/ux-audit-2026-12-15/public-terms-390.jpg
[realLoginMenu]: reports/ux-audit-2026-12-15/realLoginMenu.jpg
[registered]: reports/ux-audit-2026-12-15/registered.jpg
[roadCreate]: reports/ux-audit-2026-12-15/roadCreate.jpg
[roadWidth]: reports/ux-audit-2026-12-15/roadWidth.jpg
[salaryDecimal]: reports/ux-audit-2026-12-15/salaryDecimal.jpg
[salaryDetail]: reports/ux-audit-2026-12-15/salaryDetail.jpg
[saveControl]: reports/ux-audit-2026-12-15/saveControl.jpg
[signupCTA]: reports/ux-audit-2026-12-15/signupCTA.jpg
[step1]: reports/ux-audit-2026-12-15/step1.jpg
[step2]: reports/ux-audit-2026-12-15/step2.jpg
[storage]: reports/ux-audit-2026-12-15/storage.jpg
[storageCheck]: reports/ux-audit-2026-12-15/storageCheck.jpg
[tailor]: reports/ux-audit-2026-12-15/tailor.jpg
[validReset]: reports/ux-audit-2026-12-15/validReset.jpg
