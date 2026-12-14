# Projektstand

**Stand:** 14. Dezember 2026 · `main` = live (#204).

Aktueller Stand, nächste Schritte und offene Punkte. Was die App kann, steht in [funktionen.md](funktionen.md), wie entwickelt wird in [entwicklung.md](entwicklung.md), einen Überblick über alle Dokumente gibt [docs/README.md](README.md).

## Kurzfassung

- **Was ist das?** Eine mobile Web-App (PWA) für die Jungschar und die Minis der **Pfarre Hofkirchen an der Trattnach**. Später vielleicht ein Vorzeigemodell für die KJS OÖ.
- **Phase:** Phase 1 (MVP) wird gebaut, **ausschließlich mit Fantasiedaten**. Vor der öffentlichen Nutzung mit echten Daten braucht es die Freigabe von Pfarre und diözesanem Datenschutzreferat (Phase 0 als „Tor vor dem Go-live“).
- **Live (Testversion):** https://watzingerm21052.github.io/jungschar-hub/ (Suchmaschinen sind gesperrt)
- **Repo:** https://github.com/WatzingerM21052/jungschar-hub
- **Konzept:** [docs/konzept/konzept-v2.md](konzept/konzept-v2.md)

## Zuletzt erledigt

- **6.–8.12.:** Familienseiten, Designs-Werkstatt mit 14 Bereichen, Themes-Editor mit neun Themes, eigene Welt und Szenen je Theme, Fußzeilen-Kulisse, Hell/Dunkel mit Nachtfassung und Kontrast-Scan ([Verlauf](archiv/verlauf/designs-themes-dunkel.md)).
- **8.–11.12. (#191):** Alles entfernbar (Abzeichen, Gruppe, Auflösungsanfrage), Review-Reste, Dunkelmodus am Handy, Spielesammlung mit Varianten und 124 Spielen, Repository-Auftritt (README, Sicherheitsrichtlinie, Mitwirken, Verhaltenskodex, COPYRIGHT, TRADEMARKS), Speicherentscheidung D1/R2 mit Backblaze B2 als Ausweichlösung, datumsunabhängige Tests.
- **11.12. (#192):** Dokumentation nach Themen geordnet (ein Dokument je Thema), Dienstleister und Datenflüsse in [datenschutz.md](datenschutz.md), Vorlagen für Issues, Pull Requests und Discussions. Discussions sind eingeschaltet, #145 und #146 geschlossen.
- **11.12.:** Die Demo-Uhr läuft nach dem 12.12. in einem Kreis von 8 Wochen durch die Testdaten weiter, mit dem echten Wochentag (`demoStichtag`). Startseite, Fundbüro und Abenteuer-Pass nutzen sie jetzt auch. Probelauf an einem beliebigen Tag: `E2E_DATUM=2027-03-01 npx playwright test`. Das Protokoll nennt bei Umbenennungen den alten und den neuen Namen, bei Gruppenwechseln, Zuordnen, Herausnehmen und „nicht mehr dabei“ die Gruppe, dazu das Abzeichen, die Aktion der Küchenübersicht und bei Stufe und Rechten, was sich geändert hat. Lizenzangaben nachgeschärft (AGPL § 7 lit. e in TRADEMARKS, Schriftarten in COPYRIGHT, `license` in allen `package.json`).
- **12.12.:** Abenteuer-Pass neu: Das aufgeklappte Heft ist der Standard (Steckbrief mit Foto, erstem und letztem Abenteuer, Aufnäher mit Datumsstempel, Abendlicht unter der Lampe, Lesezeichen je Jungscharjahr). Dazu kommen das Aufnähertuch am Lagerfeuer und das Erinnerungsalbum, die Wanderkarte bleibt. Alle drei neuen Ansichten zeigen je Jungscharjahr Blätter mit wenigen Plätzen und gehen mit jeder Menge Abzeichen um: Ab vier Blättern gibt es Jahr, Blatt und Suche, gezeichnet wird immer nur ein Blatt (getestet bis 5 000, Aufteilung bis 100 000). Neu dazu die Stile Reisepass (Stempel in Tinte), Sternenhimmel (bewegliche Sternkarte über der nächtlichen Landschaft, rund 180 Sternbilder aus Tierkreis, echtem Himmel, Abenteuer und Jungschar, je Jahr jedes einmal; dazu eine schlichte Fassung für ältere Geräte) und Lager-Rucksack (Aufnäher mit Namensband); die Wanderkarte zeigt jetzt je Jahr Karten zu acht Stationen statt einer endlosen Karte. Jahre stehen überall absteigend, das aktuelle zuerst. Testfamilie Steinbauer mit neun Kindern von keinem bis zu 10 000 Abzeichen; Kinderwahl ab fünf Kindern als Klappwahl mit Suche. Weiterhin ohne Zähler. Dunkelmodus: Kontrastfehler behoben, der Scan findet nichts mehr. Spielesammlung: 160 Spiele.
- **12.12. (Roter Faden):** Kein natives Auswahlfeld mehr: Alle Filter und Formular-Auswahlen nutzen die eigene Klappliste (Klappwahl) im Design der Seite, als Pille in Filterleisten oder im Feld-Look in Formularen. Ab mehr als zehn Einträgen hat sie ein Suchfeld und zeigt höchstens 60 Treffer (hält 100 Jahre und tausende Personen aus). Sortieren in der Spielesammlung im selben Look, gesperrte Knöpfe sagen, was fehlt. Das Dorf hinter den Leitungsseiten ist jetzt satt grün und farbig wie die Landschaft der Familien, auch nachts (bisher blass und blausilbern). Geprüft und ohne Änderungsbedarf: `title`-Hinweise (alle haben einen zugänglichen Ersatz), Schriftangaben (nur Tokens, Monospace im Reisepass bewusst).
- **12.12. (Tageszeit überall):** Hinter allen Seiten liegt ein Himmel über die ganze Höhe, der sich mit der Tageszeit ändert (Morgenrot, Vormittag, Nachmittag, Abendrot, Nacht mit Mond und Sternen). Neuer Standard für die Darstellung ist „Nach Tageszeit“: tagsüber hell, nachts dunkel, damit Himmel und Schrift immer zusammenpassen. Das Dorf der Leitung und der Lagerplatz in der Fußzeile haben nachts eine tiefe, farbige Nacht statt Graufilter. Im Dorf fehlten tagsüber Sonne, Wolken und die großen Alpen, das ist behoben. Zum Durchschauen: `/muster/tageszeit` (feste Tageszeit und Darstellung). Spiele können Klassiker mehrerer Orte sein („Hofkirchner Klassiker“, „Linzer Klassiker“ …): jede Leitung kennzeichnet im Formular, die Sammlung filtert danach, die Detailseite zeigt, wer es wann gekennzeichnet hat.
- **13.12. (Dunkel ruhig, Demo wie Echtbetrieb):** Dunkelmodus passt jetzt überall, auch auf Detailseiten (Spiel, Aktion, Kindermappe, Galerie) und im Abenteuer-Pass in allen acht Stilen samt Abzeichen-Dialog und leerem Platz „noch frei“; die alten hellen Papier-Inseln sind weg. Die Wanderkarte ist wieder ein langer, durchgehender Weg über die ganze Breite (eine Spur breiter, feinere Ränder): Sie zeigt zuerst zwei Jungscharjahre bzw. 40 Abzeichen, „Mehr laden“ und „Alles laden“ holen den Rest (sonst 300 auf einmal), die Suche findet auch Älteres. Gezeichnet wird nur, was im Blick ist, auch mit 10 000 Abzeichen flüssig. Aktionen: echte Anmeldung und Abmeldung mit Rückfrage statt „Noch nicht verfügbar“ (Demo wie Echtbetrieb), Plätze zählen mit, nach Anmeldeschluss geschlossen, beides steht im Protokoll. Startseite ohne Umklappen des Kalenderblatts, Minis-Plan mit Innenabstand in der eigenen Woche. Tests mit fester Uhr (12.12.2026), auch die Playwright-Tests; `E2E_DATUM` wählt weiterhin einen anderen Tag.
- **13.12. (Dorf mit mehr Detail):** Das Dorf hinter den Leitungsseiten hat Dachziegel, Fensterkreuze und Haustüren, Gärten mit Hecke, Beeten und Staketenzaun, Felder im Mittelgrund, ein Zifferblatt an der Kirchturmuhr, Pflaster auf dem Weg, eine Bank und Büsche im Vordergrund; zwei Häuser mehr in der hinteren Reihe. Alles aus den Dorffarben, passt zu jeder Tageszeit und nachts.
- **13.12. (#199, Design-Runde Fundbüro und Archiv):** Fundbüro als Korkwand mit Fundzetteln (Standard): Reißnagel oder Klebestreifen, Bild wie ein Foto, „seit …“, Fundort und Abreißstreifen „Gehört uns!“; hat sich eine Familie gemeldet, fehlt ein Streifen. Dazu Fundregal und Schaufenster, die Wäscheleine bleibt wählbar. Archiv als Zeitstrahl über alle Bereiche (Standard): nach Monaten, Bereiche ein- und ausblendbar, gemeinsame Suche, vom Uhr-Symbol einer Seite kommend nur deren Bereich. Dazu Jahrbuch und Karteikasten; Reiter, Aktenschrank und Kacheln bleiben, alle mit denselben Bereichsfarben. Alle Ansichten mit Skizze in der Design-Werkstatt, Dunkelmodus und Handy geprüft, höchstens 60 (Fundbüro 24) je Seite.
- **13.12. (Roter-Faden-Audit):** Alle Seiten am PC und am Handy verglichen. Vereinheitlicht: Gesperrte Knöpfe sind nie mehr stumm ausgegraut, neuer Baustein `GesperrtKnopf` erklärt beim Antippen „Kommt mit dem Echtbetrieb“ (Konto & Sicherheit, PDF-Export). Lupe in der Spiele-Suche wie bei allen Suchfeldern. Filter-Beschriftung bei Aktionen links neben dem Feld wie bei Kalender und Spielen. Untertitel auf den Übersichten Aktivitäten, Entdecken, Organisation und Menü. Die Hilfe-Seite heißt überall „Hilfe & Kinderschutz“. Bewusst eigen bleiben der Minis-Kopf, die schmalen Textseiten und die Bühnen-Designs.
- **13.12. (#200, Design-Runde Profil, Kontakt, Rechtliches):** Profil als Ausweis (Standard), dazu Türschild & Schlüsselbrett, Steckbrief und Karten. Feedback & Kontakt als Briefkasten (Standard), dazu Schreibtisch, Gespräch und Karten. Impressum, Datenschutz und Nutzungsbedingungen als drei getrennte Seiten mit Umschalter, Standard „Dokument“ mit mitlaufendem Inhaltsverzeichnis, Klappwahl am Handy, Stand und Drucken; dazu Aktenblatt, Schaukasten, Kurz & ausführlich und Schlicht. Vollständiger Mustertext mit sichtbaren Marken „Fehlt“/„Prüfen“; echte Angaben von Pfarre und Diözese liegen nur privat, im Repo stehen Platzhalter, offene Rechtsfragen R1–R10 in [datenschutz.md](datenschutz.md). Anleitung mit Reitern je Kontoart und Lageplan je Schritt, Einstellungen, Konto & Sicherheit und Hilfe neu gestaltet.
- **14.12. (Ideenkiste und Spielgeschichten):** Spiele, Gruppenstunden und Spielgeschichten stehen in der Navigation als ein Punkt **Ideenkiste**, oben auf allen drei Seiten Reiter zum Wechseln. Neuer Bereich **Spielgeschichten**: Reisen (Rahmengeschichte mit Kapiteln, Ritual, Rollen der Leitung, Spiele je Station) und Geländespiele mit Posten (Rolle, was man bringen muss, Aufgabe, was man bekommt, „kommt zuletzt“, Sätze für die Rolle, Hinweise), bei Nacht mit Alternative, Lichtstation und gutem Ende; Druck von Regiebuch, Pass für die Kinder und Rollen- bzw. Postenkarten; Bearbeiten-Dialog mit Live-Prüfung (fehlende Rolle, Spiel passt nicht). 13 Geschichten: 11 eigene (u. a. das Nachtgeländespiel „Unterschriften für den Spielplatz“ nach der Idee des Users), dazu die Nachtaktion „Mission für die Rettung der Zukunft“ von vollbunt vollständig mit Quelle und Link ganz unten (Nutzung vom User zugesagt, Datei `spielgeschichtenVollbunt.ts`). vollbunt und die Linzer Nachtaktionen-Mappe stehen in der Anleitung bei den offiziellen Angeboten statt als Kasten auf den Seiten. Neuer Baustein `FilterZuruecksetzen` (Pille mit ×) statt Standardknopf. Kontrast-Scan kann `JH_MODUS` (hell/dunkel) und `JH_SITZUNG` (Anmeldung ohne Login-Seite) und meldet leere Seiten; alle Ideenkiste-Seiten in 8 Themes × hell/dunkel ohne Fund (dabei Kartenbänder bei Bento/Klar hell nachgedunkelt).
- **14.12. (Rest von Block B):** Das Spiel-Formular („Spiel anlegen“, „Bearbeiten“) hat den Dialogstil von Gruppenstunden und Spielgeschichten: oben „Worum es geht“ und „Eckdaten“ (Ort als Kacheln, Alter und Dauer mit −/+, „Wird abends gespielt“ als Schalter), darunter Material sowie Bild und Klassiker, ganz unten zugeklappt „Darauf achten und Varianten“ (klappt beim Bearbeiten auf, wenn es welche gibt). Ein geleertes Zahlenfeld fällt beim Speichern auf den Standard zurück statt auf 0. An den Posten der Geländespiele lassen sich jetzt Spiele hinzufügen und entfernen wie in den Phasen (gleicher Baustein `SpieleWahl`), samt Grund, wenn ein Spiel nicht passt, und Knopf zum Verlängern (höchstens 60 Min je Posten).
- **13.12. (#203, Gruppenstunden: Spiele je Phase, neuer Bearbeitungsdialog):** Nach User-Rückmeldung (Spiele ließen sich nicht hinzufügen, Material doppelt eintragen, Dialog nicht professionell, kein Menü in der Detailansicht, Menü auf den Karten abgeschnitten). Material und „Darauf achten“ kommen jetzt automatisch aus den verknüpften Spielen (mit Spielnamen), die Stunde nennt nur ihr Zusatzmaterial. Neuer Dialog: Eckdaten als Kacheln (Art, Wo), Anlass gruppiert nach Zeit im Jahr, Alter mit −/+, „Braucht Dunkelheit“; Ablauf über die volle Breite mit Zeitleiste, Phasen als Karten (verschieben, entfernen, Minuten in Fünferschritten), Spiele je Phase über eine Suchliste hinzufügen (passende zuerst) und mit × entfernen; passt ein Spiel nicht (Alter ±1 Jahr, Ort, Dunkelheit), steht der Grund dabei, zu kurze Phasen lassen sich mit einem Tipp verlängern. Modell: neue Art Spielestunde, Felder Anlass (26 Anlässe von Jungscharstart bis Lager, inkl. 1.–4. Adventwoche) und Ort; Filter Wann (Zeitraum oder Anlass) und Wo. Strenger Datentest: jedes verknüpfte Spiel passt, kein eigenes Material doppelt; dabei 17 Fehler in den bisherigen 24 Ideen behoben. Detailseite mit sichtbarem „Bearbeiten“, im ⋯ „Als Kopie anlegen“. ⋯-Menüs app-weit: rücken beim Öffnen ins Bild (am Handy lagen sie unter der unteren Leiste). Dazu **35 neue Ideen (jetzt 59)** in eigenen Worten (Datei `gruppenstundenJahr.ts`): eine Reihe für die vier Adventwochen (wachsam sein, Johannes und Barbarazweige, Gaudete mit rosa Kerze, Herbergssuche), Weihnachtsfeier, Allerheiligen, Kinderrechte, Wärme teilen, Palmbuschen, Frühling, Schöpfung, Muttertag, Ferienbeginn, Lagerfeuerabend; 14 Spielestunden mit stimmigem Aufbau (Aufwärmen, Hauptteil, ruhiger Abschluss), z. B. Kennenlernen drinnen und draußen, Schnee, Sturm, Kälte, Regentag, Kooperation, ruhige Stunde, Gelände, Nachtspiele im Lager, Fasching, Ostern, Erntedank. Jeder Anlass hat jetzt mindestens eine Gruppenstunde (Test). Sortieren nach Jahreslauf, Hinzugefügt, Name, Dauer, Alter (auf/ab). Nach dem Anlegen öffnet sich die neue Idee gleich.
- **13.12. (#202, Spielesammlung ausgebaut, Gruppenstunden):** 71 neue Spiele (jetzt 231) in eigenen Worten, abgeglichen mit Titeln aus Jungschar-Sammlungen und der Grundschulung: Kennenlernen, Bewegung, Kooperation, Ruhiges, Gelände, Theater, Abende im Lager, Kirchenjahr. Neues Feld „Darauf achten“ (Sicherheit, Allergien, Absprachen) bei 26 Spielen und im Formular. Die Spielseite hat „Passt auch“ mit drei ähnlichen Spielen (Ort, Alter, Dauer), einen Druckknopf für eine saubere A4-Karte und „Kommt vor in“ mit den Gruppenstunden, die das Spiel verwenden. Neuer Bereich **Gruppenstunden** unter Entdecken: 16 fertige Stunden und 8 Bastelideen fürs ganze Jahr, Suche, Filter nach Art, Zeit im Jahr und Alter, Detailseite mit Ziel, Material zum Abhaken und Ablauf als Zeitleiste mit Minuten; Phasen verlinken passende Spiele. Die Leitung legt an, bearbeitet (Phasen hinzufügen und entfernen) und löscht mit Rückgängig.

## Als Nächstes (die Projektleitung wählt)

1. **Weitere fertige Geschichten** von vollbunt oder aus der Linzer Nachtaktionen-Mappe nur, wenn der User den Text liefert (vollständig mit Quelle, wie `spielgeschichtenVollbunt.ts`).
2. **Blöcke C–F** laut Plan (Block B ist fertig, als Nächstes C) in `JungscharHub/intern/plan-2026-12-13-spielgeschichten-und-vorschlaege.md` (freigegeben): C Merken/Wochenplan + Last-Minute-Vorschlag, D Rituale + Materialkiste, E Lagerplaner, F Elternbriefe. Je Block ein PR.
3. **Sichtung** des neuen Abenteuer-Passes, der Klapplisten und von Dunkel auf dem eigenen Handy.
4. **Design-Runde** Profil, Feedback, Kontakt, Impressum aufwerten (Fundbüro und Archiv erledigt, #199).
5. **Spielesammlung weiter ausbauen** (mehr Spiele; Anhänge brauchen das Backend).
6. **Backend #38 mit dem Sicherheits-Paket** ([backend.md](backend.md)): zurückgestellt bis das Frontend fertig ist. Davon hängen Wochenordnung, eigene Bilder, Push und Anhänge ab.
7. **Organisatorisch (Phase 0)** und Rechtstexte (#39): macht die Projektleitung. Die Seiten `/impressum`, `/datenschutz` und `/nutzungsbedingungen` stehen, die Texte werden vor dem Go-live abgestimmt.

## Offene Fragen an die Projektleitung

- Keine. (11.12.: Das Jungschar-Zeichen bleibt vorerst im Repository, bis die Abstimmung mit der KJS erfolgt ist, E8.)

## Jährlich

- **OÖ-Ferien:** Die App rechnet sie nach dem Schulzeitgesetz selbst aus. Sobald das BMB das neue Schuljahr veröffentlicht (für 2027/28 noch nicht, Stand 11.12.2026), in `apps/web` `npm run ferien:abgleich` laufen lassen; bei einer Abweichung `ooeFerienImSchuljahr` anpassen.

## Weitere Bausteine

- Impressum, Datenschutzinformation, Nutzungsbedingungen (#39): Die Seiten stehen, die Texte werden vor dem Go-live mit Pfarre und Datenschutzreferat abgestimmt.
- PWA: Grundgerüst steht (P9e2); offen sind Push und der Speicher für Server-Daten (#40, #38).
- Später, nach DSFA-Freigabe (Phase 2): Anmeldung mit Notfalldaten, Lager-Modus offline, Galerie mit echten Fotos.
- Mögliche Erweiterungen aus dem Leitungsbereich: Warteliste, Anmeldung durch Familien (Phase 2), PDF-Export der Anmeldelisten.

## Für später gesammelt

- **Alles, was man hinzufügt, muss man auch wieder entfernen können** (Wunsch vom 25.10.). Es kann immer etwas versehentlich angekreuzt werden. Prüfen und vervollständigen:
  - Erledigt 8.12.: Abzeichen (auch eingeteilte GL für eigene Vergaben), Anwesenheit, GL aus Gruppe nehmen, Auflösungsanfrage.
  - Weitere Stellen, an denen nur Hinzufügen geht, bei neuen Funktionen gleich mitdenken.
  - Entfernen immer protokollieren. Rückgängig ist besser als Rückfrage, wo es nur einen selbst betrifft.
- **Spielesammlung ausbauen und Bereich für Gruppenstunden** (Wunsch vom 2.11., genauer definieren wir es später gemeinsam):
  - **Mehr Spiele** (seit 11.12. sind es 160, weitere gern). Dazu Ideen online recherchieren und in eigenen Worten neu beschreiben, nichts 1:1 übernehmen. Fremde Dokumente nur verlinken (Konzept: voll.bunt und KJS-Behelfe werden ohne Vereinbarung nicht übernommen).
  - **Quellen:**
    - https://www.jungschar.at/ferienlager/spielesammlung
    - https://www.jungschar.it/wordpress-2016/wp-content/uploads/2020/05/P%C3%A4dagogische-und-inhaltliche-Grundlagen.pdf
    - https://vollbunt.jungschar.at/suche/t-praxisbaustein
    - https://spiele.wien.jungschar.at/
    - https://www.dioezese-linz.at/institution/8059/jungschar/material/weiteresmaterial/article/22717.html
    - Dokumentvorlagen: https://www.dioezese-linz.at/institution/8059/jungschar/material/dokumentvorlagen
    - lokal `E:\Matthias Watzinger\Jungschar-Minileiterschulung August 2026` und `code/main/Spielideen/` (beides privat, nie einchecken)
  - **Anleitungen gut strukturiert und verständlich,** damit sich alle auskennen, mit einem festen Aufbau für jedes Spiel: Worum geht's, Vorbereitung, Ablauf in Schritten, Regeln/Sonderfälle, Varianten, Material, Alter/Gruppe/Dauer. Heute: `ablauf` wird auf der Detailseite in Schritte zerlegt, dazu optional `regeln`, `varianten` (seit 8.12.) und `quelle`.
  - **Detailseite je Spiel** (`/spiele/[id]`, **seit #156 da**): Dort ist Platz für die volle Anleitung mit Schritten, Regeln, Varianten, Material, Anhängen und ggf. Illustration (Bildwelt aus dem Rework). Die Übersicht bleibt kompakt mit Karte bzw. Zeile und Link zur Detailseite statt Aufklappen.
  - **Anhänge:** Anleitungen zusätzlich als PDF oder andere Datei anhängen, auch offizielle Anleitungen. Das braucht das Backend (R2), Upload-Grenzen, Dateitypen und eine Sicherheitsprüfung (offen wie bei den Termin-Anhängen, Rework-Brief §18). Fremde Dokumente möglichst als Link anhängen, Dateien nur mit Erlaubnis bzw. eigene.
  - **Später eigener Bereich** für Gruppenstunden und Aktionen wie Basteln usw.
- **Mehrere Jungscharen aus verschiedenen Orten.** Heute gibt es nur Gruppen einer Jungschar, dann müssen Sicht und Teamarbeit je Jungschar getrennt werden.
- **Design-Runde** (Wünsche vom 19.10.):
  - Mehr mit Dialogen arbeiten. Icon-Knöpfe und ein „ⓘ“ mit Erklärung statt großer Knöpfe.
  - Jede Bezeichnung ohne Vorwissen verständlich, z. B. nicht nur „Erlaubnisse: Kleingruppe“.
  - Kompakter und übersichtlicher, jugendfreundlich und freundlich für Eltern, die mit Technik wenig zu tun haben.
  - Dazu: die Farbe der Füchse im Kalender, der doppelte Hinweis „Leitungsraum“ über dem Rücklink. (Die Foto-Karte ist mit D2 ins Stammblatt gewandert.)
  - **„wird protokolliert“ soll nirgends in der Oberfläche stehen** (Entscheidung 17.10.). Protokolliert wird trotzdem, das steht einmal in der Datenschutzinformation. Vorschläge, einen solchen Hinweis einzublenden, entfallen.
- **Offene Kleinigkeiten aus Reviews:**
  - Aus 5a: `verwaltungAktionen.svelte.ts` (über 650 Zeilen) bei weiterem Wachstum aufteilen. (Doppelte Auflösungstexte zusammengeführt 12.12.; Zeichenzähler, Rückgängig und Reiter „Papierkorb“ erledigt bzw. schon gelöst, 8.12.)
  - Aus 6: „Gruppe bearbeitet“ zeigt im Schnappschuss den neuen Namen, Löschfälle den alten. Gesperrte Kinder haben kein ⋯-Menü und damit kein „Protokoll ansehen“, der Weg geht über den Kind-Filter. Die Uhrzeiten der Startdaten hängen von der Zeitzone ab.

## Phase 0 und offene Entscheidungen

Gespräch mit der Pfarrleitung (#14), Datenschutzreferat der Diözese (#15), KJS Linz (#16), DSFA (#17), AVV (#18), Einwilligungstexte (#19), Leiter-Onboarding (#20). Der Datenschutzreferent bekommt erst ganz am Ende alles auf einmal: [datenschutz.md](datenschutz.md).

### Offene Entscheidungen

| #   | Frage                                      | Issue |
| --- | ------------------------------------------ | ----- |
| E2  | Pfarrleitung als Verantwortlicher          | #4    |
| E3  | Nutzt die Pfarre die Mini-App der KJSÖ?    | #5    |
| E4  | Rechtsgrundlage Gruppenzugehörigkeit       | #6    |
| E6  | Pfarr-Admin und Datenschutzzuständige*r    | #8    |
| E7  | Speicherfristen                            | #9    |
| E8  | Projektname und **Jungschar-Logo**         | #10   |
| E9  | Interesse der KJS OÖ (DiLK)                | #11   |
| E10 | Haftpflicht für den ehrenamtlichen Betrieb | #12   |
| E11 | Foto-Einwilligung 14–17                    | #13   |

E1 (Hofkirchen an der Trattnach) und E5 (Hosting) sind entschieden.
