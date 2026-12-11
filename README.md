# Warm-up Coach – Bèta

Afzonderlijke testomgeving, versie 6.1 Beta 1.1, gebaseerd op Alpha 4.1. Niet de productieapp.

- GitHub Pages: main, / (root).
- Eigen manifest-ID en serviceworker-scope door de aparte repository-URL.
- Eigen browserprofielsleutel `cxWarmupCoach.beta.preference`. Geen automatische productie-import. Exporteer in productie en importeer hier via Mijn profiel.
- Coachlinks: `?wu=WU40` opent het protocol; geen persoonsgegevens in de link.
- Protocollen en rekenengine zijn ongewijzigd ten opzichte van Alpha 4.1. De nieuwe doseringen zijn nog niet in de wedstrijdpraktijk gevalideerd.
- Geen centrale opslag of automatische verzending van evaluaties.

## Tests

`node --test source/alpha3/classifier.test.mjs source/alpha3/engine.test.mjs source/alpha3/alpha3.test.mjs source/alpha3/alpha41.test.mjs pwa-cache.test.mjs`

De workflow test daarnaast PWA-installatie, opslagisolatie, offline navigatie en coachlinks in Chromium. Een fysieke Android/iOS-acceptatietest blijft nodig.

## Versiehistorie

De pagina **Meer → Wat is nieuw?** bevat de versiehistorie vanaf Beta 1. Voeg bij iedere nieuwe release bovenaan `RELEASE_HISTORY` in `index.html` een versie, datum en begrijpelijke wijzigingen toe. Werk ook de zichtbare versienummers, de PWA-cacheversie en de regressietests bij. De weergavevoorkeur wordt apart lokaal opgeslagen in `cxWarmupCoach.beta.workoutView`; de profielopslag blijft ongewijzigd.

## Taal en coaching

Gebruik richtinggevende, concrete taal in alle schermen. De app bepaalt het persoonlijke warming-upadvies op basis van profiel, wedstrijd en omstandigheden. De persoonlijke evaluatie verfijnt de afstemming. Vermijd ontwikkelterminologie (zoals concept of nog niet gevalideerd) in rennersgerichte teksten. Houd technische validatiestatus intern correct en behoud de bestaande veiligheids-, herstel- en geschiktheidscontroles.

## UI Beta 1.8

De RPE-gids, grafiek en uitvoeringsblokken delen dezelfde kleurindeling. Profielillustraties zijn inline SVG en werken zonder externe assets. Windrichting is bij individuele disciplines geen rekenparameter; expliciete startbelasting en waaierverwachting bepalen de relevante koersvoorbereiding.

## UI Beta 1.9

Schrijf als wielertrainer: leg uit wat de renner doet en waarom. Gebruik één hoofdtitel, concrete profielinformatie en uitvoeringsinstructies. Horizontale touch-navigatie volgt de fysieke tabvolgorde: vinger naar rechts gaat naar het tabblad links, vinger naar links naar het tabblad rechts. Geen wrap, subpagina’s blijven via hun eigen navigatie toegankelijk, interactieve elementen en systeemranden zijn uitgesloten.

## UI Beta 1.10

De tien portretten zijn uitsneden van het door André goedgekeurde ontwerp, opgeslagen in `rider-profiles.jpg` als één geoptimaliseerde contact sheet (5 × 2, 220 × 200 px per portret). De index bepaalt de CSS-achtergrondpositie; de afbeelding is onderdeel van de PWA-precache. Alle 42 bibliotheekkaarten gebruiken een compacte grafiek op basis van de werkelijke blokduren en RPE, met dezelfde intensiteitskleuren als het advies. De detailgrafiek staat direct onder de introductiekaart. De trainingsdata en rekenengine zijn ongewijzigd.

## 6.1 Beta 1.0 – Premium Experience

Design tokens, consistente hoeken, schaduwen, iconen en getalnotatie. Animaties van 110–260 ms zijn beperkt tot werkelijke navigatie, nieuwe detailkaarten, nieuw advies en geopende profielgroepen; gewone renders blijven rustig. Respecteert `prefers-reduced-motion`. Geen nieuwe afhankelijkheden, geen wijzigingen aan engine/protocollen of lokale opslagsleutels. De productieomgeving is ongewijzigd.

## 6.1 Beta 1.1 – Premium Colour Refinement

Neutrale achtergrond, witte oppervlakken, donkerblauwe hero-kaarten, witte secundaire knoppen en blauw voor actie/selectie. Invoervelden houden voldoende zichtbare omlijning; print gebruikt lichte kaarten. RPE-kleuren, animaties, opslagsleutels en engine blijven ongewijzigd. Nieuwe browsertests controleren berekende kleuren, contrast, print en mobiele breedtes.

## 6.2 Beta 1.0 – Precision Layout

Shared layout spacing of 4/8/16/24/32 px; 48 px minimum primary control height and 8 px spacing between choice buttons. Consistent page alignment and adaptive 8 px gutters on very narrow screens, 16 px on phones, 24 px on wider screens. Compact execution intentionally uses 4/8 px spacing; expanded uses more room. Optical and safe-area offsets remain independent. Existing engine, data, colors, motion and profile keys unchanged.
