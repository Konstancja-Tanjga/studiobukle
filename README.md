# studiobukle

Nowa strona i identyfikacja wizualna pracowni tapicerskiej **studiobukle** (wcześniej „Pracownia Nad Leśnym”) z pomorza. Pracownia odnawia meble, także antyki, robi meble tapicerowane na zamówienie i szyje dekoracje okien: zasłony, rolety rzymskie, abażury i poduszki.

Strona mówi przede wszystkim do **projektantów wnętrz**. Ma od razu pokazać, czym zajmuje się pracownia, i zachęcić do rozmowy o projekcie: „Porozmawiajmy o Twoim projekcie”, pierwsze 30 minut bezpłatnie.

Projekt i realizacja: Konstancja Tanjga-Nawrot.

## Stan

Etap prototypu. Kierunek wizualny, nazwa i znak są zatwierdzone, treści i zdjęcia czekają na materiały od pracowni. Zdjęcia realizacji i portret to na razie zdjęcia zastępcze z [Pexels](https://www.pexels.com), a opisy realizacji są przykładowe (w kodzie oznaczone klasą `.todo`). Dlatego cała strona ma nagłówek `noindex`.

Podgląd: https://studiobukle.vercel.app, docelowo https://studiobukle.pl

## Strony

| Plik | Co to jest |
|---|---|
| `prototyp-bukle.html` | Strona główna (pod adresem `/`). Na komputerze tekst po lewej, a po prawej przez cały czas wideo albo zdjęcie realizacji z obszaru, o którym się czyta. Na telefonie osobny układ. |
| `realizacje.html` | Wszystkie realizacje: zakładki obszarów, filtry (mebel, wnętrze, tkanina, kolor, styl), stan w adresie, okno ze zdjęciami przed i po. |
| `renowacja.html` | Podstrona obszaru: meble nowoczesne i mid-century, antyki, proces i naturalne materiały. Wspólne style podstron w `assets/css/podstrona.css`, zdjęcia w `assets/img/podstrony/`. |
| `meble-na-zamowienie.html` | Podstrona obszaru: banquette, siedziska ogrodowe, poduszki na siedziska, zagłówki (ilustracje kształtów), pufy. |
| `dekoracje.html` | Podstrona obszaru: zasłony (5 wykończeń), rolety rzymskie, lambrekiny, poduszki, abażury i inne dodatki. |
| `polityka-prywatnosci.html` | Szkic polityki prywatności do sprawdzenia przez prawnika. |
| `obicie.html` | Narzędzie na telefon „Twój mebel w nowej tkaninie”: zdjęcie mebla, zaznaczenie obicia, podgląd w wybranej tkaninie. Drewniane nogi i rama są pomijane, a wielkość wzoru liczy się w centymetrach (`raport` w tablicy `FABRICS`) względem wysokości mebla. Wzór układa się w perspektywie na oparciu, siedzisku i bokach: `assets/js/uklad-worker.js` liczy głębię zdjęcia, a `assets/js/uklad.js` rozwija na niej tkaninę. Model (27 MB) pobiera się dopiero po wybraniu tkaniny we wzór. Zdjęcie nie opuszcza telefonu. |
| `ksiega-znaku.html` | Księga znaku, 20 stron A4 (przycisk „Zapisz jako PDF”). |
| `etykiety.html` | Etykiety z ceną do wydruku w domu: formularz i arkusz A4 z trzema zawieszkami. |
| `mobile-bukle.html` | Podgląd strony na siedmiu telefonach. |
| `kierunki*.html`, `nazwy.html`, `typografia.html`, `prototyp-pelna-wysokosc.html`, `mobile-pelna-wysokosc.html` | Archiwum wcześniejszych rund: kierunki wizualne, nazwy, kroje pisma. |

## Najważniejsze elementy strony

- **Tkaniny w 3D.** Wzornik 76 próbek z filtrami (rodzaj, kolor, wzór). Kliknięcie w próbkę obija model fotela, sofy albo rolety rzymskiej (three.js). Wzór kładzie się w skali raportu, welur ma połysk, bouclé fakturę. Bez WebGL zostaje zdjęcie próbki.
- **Realizacje.** Karuzela z suwakiem przed i po na stronie głównej i osobna strona ze wszystkimi realizacjami.
- **Rozmowa o projekcie.** Przyciski prowadzą do WhatsAppa, formularz przyjmuje zdjęcia mebla, rezerwacja konsultacji przez Calendly (stała `CALENDLY_URL` w `prototyp-bukle.html`; bez linku zostaje makieta kalendarza).
- **Ruch.** Obrazy odsłaniają się jak roleta rzymska, z mosiężną listwą na krawędzi. Nad sekcjami rysuje się mosiężna nitka z pętelką. Przy `prefers-reduced-motion` animacje są wyłączone albo uproszczone.
- **SEO.** Metadane, obrazek do udostępniania, dane strukturalne (LocalBusiness, FAQPage). `robots.txt`, `sitemap.xml` i `llms.txt` leżą w katalogu głównym. Strona jest indeksowana, archiwum rund projektowych nie.

## Identyfikacja wizualna

- **Nazwa:** studiobukle, jedno słowo, małymi literami. Bouclé to tkanina z pętelek, a „bukle” to po polsku także loki.
- **Znak:** „studio” cieńsze, „bukle” grubsze, pod spodem mosiężna nitka z jedną pętelką. Trzy propozycje sygnetu do wyboru: pętelka, „sb” i „b”.
- **Kolory:** papier `#F7F6F2`, grafit `#24231F`, zieleń `#1F3B2E` (przyciski), mosiądz `#B08D3E` (tylko linie i nitka), kreda `#3F6694` (linki).
- **Krój:** Archivo (licencja SIL Open Font), nagłówki 200, tekst 370, wyróżnienia 470.

Pliki znaku leżą w `assets/brand/`:

- `studiobukle-logotyp*.svg`, `studiobukle-sygnet-*.svg`: znak w krzywych, w kilku wersjach kolorystycznych.
- `znak.svg`: zestaw symboli SVG do stron. Wkleja się go między komentarze `<!--znak-->` i `<!--/znak-->`.
- `metka-tkana-70x20mm.svg`, `metka-podpis-40x110mm.svg`: pliki dla producenta metek, w milimetrach, tekst w krzywych.
- `studiobukle-ksiega-znaku.pdf`: księga znaku.
- `kv/`: key visuale (posty 4:5, relacja 9:16, obrazek 1200 × 630).

## Etykiety i metki

- **Etykieta z ceną:** zawieszka 60 × 100 mm, składana z paska 60 × 200 mm, więc drukuje się ją jednostronnie. Trzy na kartce A4, ze znacznikami cięcia. Puste pole drukuje się jako linia do wpisania ręcznie.
- **Metka tkana:** 50 × 20 mm, żakard, do zasłon, rolet rzymskich i poduszek, wszywana od strony podszewki. Znak w wersji pogrubionej, bo najcieńsza nić w tkaniu ma około 0,3 mm.
- **Metka z podpisem:** 40 × 90 mm, druk na taśmie bawełnianej, pod siedzisko mebla. Pola na numer, datę, tkaninę i podpis, wypełniane markerem do tkanin.

## Uruchomienie lokalnie

Strona jest statyczna, bez budowania. Wystarczy dowolny serwer plików w katalogu repozytorium, na przykład:

```sh
python3 -m http.server 8080
```

i http://localhost:8080/prototyp-bukle.html. Bez serwera (otwierając plik bezpośrednio) nie zadziała część funkcji, między innymi tkaniny w 3D.

## Publikacja

Vercel buduje gałąź `main`. Ustawienia są w `vercel.json`: strona główna z `prototyp-bukle.html`, adresy bez `.html`, nagłówek `noindex` tylko dla archiwum (kierunki, nazwy, typografia, makiety telefonów, księga znaku, etykiety). Strona działa pod https://studiobukle.pl; `www` i adres na vercel.app przekierowują tam na stałe.

## Dalsze kroki

- Materiały od pracowni: zdjęcia realizacji przed i po z opisami, portret, skan dyplomu, opinie projektantów, nazwy producentów tkanin i zgody na logotypy.
- Wybór sygnetu, wydruk próbny kolorów, wycena metek.
- Copy, osobną rundą.
- Wersja docelowa: Next.js ze statycznym eksportem, tokeny i biblioteka komponentów.

## Źródła i licencje

- Archivo: SIL Open Font License, Google Fonts.
- three.js (MIT), MediaPipe Interactive Segmenter (Apache 2.0), ładowane z CDN; onnxruntime-web (MIT), też z CDN.
- Depth Anything V2 Small (Apache 2.0), głębia ze zdjęcia: `assets/model/`, eksport ONNX z [fabio-sim/Depth-Anything-ONNX](https://github.com/fabio-sim/Depth-Anything-ONNX), skwantyzowany do 8 bitów.
- Zdjęcia zastępcze: Pexels (licencja Pexels). Do wymiany na zdjęcia pracowni.
- Wzór „Los caballos”: Konstancja Tanjga.
