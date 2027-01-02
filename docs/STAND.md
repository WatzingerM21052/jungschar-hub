# Projektstand

**Stand:** 1. Jänner 2027 · `main` = live.

Aktueller Stand, nächste Schritte und offene Punkte. Was die App kann, steht in [funktionen.md](funktionen.md), wie entwickelt wird in [entwicklung.md](entwicklung.md), einen Überblick über alle Dokumente gibt [docs/README.md](README.md).

## Kurzfassung

- **Was ist das?** Eine mobile Web-App (PWA) für die Jungschar und die Minis der **Pfarre Hofkirchen an der Trattnach**. Später vielleicht ein Vorzeigemodell für die KJS OÖ.
- **Phase:** Phase 1 (MVP) wird gebaut. Es gibt das **Testkonto** mit erfundenen Personen und den davon getrennten **echten Betrieb** ([0014](entscheidungen/0014-test-und-betrieb-getrennt.md)). Dort stehen schon Spiele, Rezepte und andere Inhalte, aber keine Kinder und Familien. Sie kommen erst nach der Freigabe durch Pfarre und diözesanes Datenschutzreferat dazu (Phase 0 als „Tor vor dem Go-live“).
- **Live (Testversion):** https://app.jungschar-hub.workers.dev/ (Suchmaschinen sind gesperrt)
- **Repo:** https://github.com/WatzingerM21052/jungschar-hub
- **Konzept:** [docs/konzept/konzept-v2.md](konzept/konzept-v2.md)

## Was der Server schon speichert

| Bereich                                                                  | Testkonto        | Echtes Konto                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------ | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Einloggen, zweiter Faktor, Passkeys, Einladungen, Rollen                 | ja               | ja ([0007](entscheidungen/0007-einloggen.md) bis [0013](entscheidungen/0013-kein-test-code.md)), auch mit Google und GitHub ([0041](entscheidungen/0041-google-und-github.md))                                                                                                    |
| Termine, Ideenkiste, Rezepte, Materialkiste, Aktionen                    | ja               | ja, die Leitung plant, Familien sehen ihre Termine ([0015](entscheidungen/0015-echtes-konto-gleiche-app.md), [0036](entscheidungen/0036-gruppenleitungen-planen-mit.md))                                                                                                          |
| Gruppen, Kinder, Notfallkarten                                           | ja               | ja, mit Rechten je Kind ([0011](entscheidungen/0011-rechte-gruppen-und-kinder.md))                                                                                                                                                                                                |
| Anmeldungen zu Aktionen                                                  | ja               | ja, Familien melden an, die Leitung sieht ihre Kinder ([0016](entscheidungen/0016-anmeldungen.md)), dazu die Küchenübersicht ([0017](entscheidungen/0017-kuechenuebersicht.md))                                                                                                   |
| Anwesenheit, Abzeichen, Abenteuer-Pass                                   | ja               | ja, mit Rechten je Kind ([0018](entscheidungen/0018-anwesenheit-und-abzeichen.md))                                                                                                                                                                                                |
| Elternbriefe, Infos, Elternabende                                        | ja               | ja, an ganze Gruppen, mit Lesestand und Zusagen ([0019](entscheidungen/0019-elternbriefe-und-infos.md))                                                                                                                                                                           |
| Minis-Dienstplan                                                         | ja               | ja, Familien nur fürs eigene Kind ([0020](entscheidungen/0020-minis-dienstplan.md))                                                                                                                                                                                               |
| Lagerplanung (Programm, Organisation)                                    | ja               | ja, für die Leitung ([0022](entscheidungen/0022-lagerplanung.md))                                                                                                                                                                                                                 |
| Fundbüro                                                                 | ja               | ja, für alle Konten, mit Vorlage oder eigenem Foto ([0023](entscheidungen/0023-fundbuero.md))                                                                                                                                                                                     |
| Galerie                                                                  | ja               | ja, Fotos hinter einem Schalter des Admins ([0029](entscheidungen/0029-fotos-und-anhaenge.md))                                                                                                                                                                                    |
| Archiv                                                                   | ja               | ja, Termine nur für Admin und Verantwortliche ([0025](entscheidungen/0025-archiv.md))                                                                                                                                                                                             |
| Feedback & Kontakt                                                       | ja, ohne Versand | ja, Antwort per E-Mail ([0026](entscheidungen/0026-feedback.md))                                                                                                                                                                                                                  |
| Verwaltung: Gruppen, Leitung, Anfragen, Konten, Ursprungs-Admin          | ja               | ja ([0021](entscheidungen/0021-ursprungs-admin-und-verwaltung.md)), Admin-Übergabe ([0056](entscheidungen/0056-admin-uebergabe.md)), Papierkorb für Kinder ([0034](entscheidungen/0034-papierkorb.md)), Rechte einschränken ([0035](entscheidungen/0035-rechte-einschraenken.md)) |
| Protokoll                                                                | ja               | ja, mit Freigabe für Familien, PDF und Archiv-Datei ([0027](entscheidungen/0027-protokoll.md))                                                                                                                                                                                    |
| Alles Übrige (Marke „Speichert noch nicht“, Liste in `lib/echt/wege.ts`) | ja               | noch nicht                                                                                                                                                                                                                                                                        |

## Zuletzt erledigt

- **1.1. (Rezepte):** Aus dem Link einer Webseite oder von einem Foto ([0043](entscheidungen/0043-rezepte-aus-link-und-foto.md)).
- **2.1. (Durchs Jahr):** Adventkalender, Festtagsgrüße, Jahresrückblick und „Erste Schritte“, ohne neue Menüpunkte ([0053](entscheidungen/0053-durchs-jahr.md)).
- **2.1. (Umfragen):** Die Leitung fragt ihre Familien, gezeigt werden nur Zahlen ([0052](entscheidungen/0052-umfragen.md)).
- **2.1. (Lagermodus ohne Internet):** „Offline mitnehmen“ bei Aktionen ([0051](entscheidungen/0051-lagermodus-offline.md)).
- **2.1. (Fahrgemeinschaften):** Angemeldete Familien bieten bei einer Aktion Plätze an oder suchen welche ([0050](entscheidungen/0050-fahrgemeinschaften.md)).
- **2.1. (Mitbringliste):** Familien sagen bei einer Aktion zu, was sie mitbringen ([0049](entscheidungen/0049-mitbringliste.md)).
- **2.1. (E-Mails):** Passwort vergessen, Einladung per E-Mail und wichtige Hinweise über ein Mailkonto der Jungschar ([0057](entscheidungen/0057-e-mails.md)).
- **2.1. (Admin-Übergabe):** Zwei Verantwortliche können beantragen, dass jemand zusätzlich Admin wird, 14 Tage Widerspruch ([0056](entscheidungen/0056-admin-uebergabe.md)).
- **2.1. (Nachrichten aufs Handy):** je Gerät einzuschalten, jedes Thema einzeln: Absagen, Änderungen, Ministrieren, Termine am Vorabend, Infos und Briefe, Anfragen ([0055](entscheidungen/0055-nachrichten-aufs-handy.md)).
- **2.1. (Sicherung):** Jede Nacht eine verschlüsselte Kopie der Datenbank, 30 Tage lang. Der Admin sieht sie in der Verwaltung ([0054](entscheidungen/0054-sicherung.md)).
- **2.1. (Kalender-Abo):** Termine kommen über einen geheimen Link in den eigenen Kalender ([0048](entscheidungen/0048-kalender-abo.md)).
- **1.1. (Patron-Teams):** Minis-Teams können einen Patron haben ([0047](entscheidungen/0047-patron-teams.md)).
- **1.1. (Mini-Führerschein):** Neue Minis sammeln zehn Haken bis zur Aufnahme ([0046](entscheidungen/0046-mini-fuehrerschein.md)).
- **1.1. (Gruppen unterwegs):** Sternsingen und Ratschen mit Einteilung in kleine Gruppen, Vorlagen zur passenden Zeit ([0045](entscheidungen/0045-gruppen-unterwegs.md)).
- **1.1. (Videos):** Kurze Videos in Alben, am Gerät verkleinert, mit denselben Regeln wie Fotos ([0044](entscheidungen/0044-videos-in-alben.md)).
- **1.1. (Wochenordnung):** Gottesdienste aus dem PDF der Pfarre übernehmen, ohne Namen und nur mit Haken ([0042](entscheidungen/0042-wochenordnung.md)).
- **1.1. (Kalender und Leitungsraum für alle):** Familien sehen im echten Konto den Kalender, Gruppenleitungen dazu Leitungsraum, Rezepte und Lagerplanung ([0036](entscheidungen/0036-gruppenleitungen-planen-mit.md)).
- **1.1. (Gruppen löschen und auflösen):** Leere Gruppen lassen sich löschen, Gruppen mit Kindern auflösen. 30 Tage lang holt man sie samt Kindern zurück.
- **1.1. (Protokoll):** Für die Familie freigeben, als PDF und als Archiv-Datei ([0027](entscheidungen/0027-protokoll.md)).
- **1.1. (Foto zum Erkennen):** Familien können ein Foto erlauben, das nur die Gruppenleitung sieht. Der Schalter ist aus, bis das Datenschutzreferat zustimmt ([0037](entscheidungen/0037-foto-zum-erkennen.md)).
- **1.1. (Eigene Bilder):** Auch Abzeichen und Gruppen nehmen ein eigenes Bild, dazu gibt es zehn neue Aufnäher ([0028](entscheidungen/0028-eigene-bilder.md)).
- **1.1. (Rezept-Import):** Mengen bleiben auch bei „zum Bestreuen“ erhalten, lange Zutatenlisten brechen nicht mehr ab, das Gewicht in Klammern zählt vor Tasse und Löffel.
- **1.1. (Weniger Text):** Untertitel, die nur den Seitennamen umschreiben, sind weg, lange Erklärungen gekürzt oder hinter dem ⓘ. Einwilligungen, Datenschutz und Warnungen vor dem Löschen bleiben ausführlich.
- **1.1. (Rechte einschränken):** Der Admin nimmt einer Gruppenleitung auch im echten Konto einzelne Rechte weg und gibt sie zurück. Ansehen bleibt erlaubt, der Server prüft jede Änderung selbst ([0035](entscheidungen/0035-rechte-einschraenken.md)).
- **31.12. (Papierkorb):** Gelöschte Kinder bleiben im echten Konto 30 Tage im Papierkorb, der Admin holt sie zurück. Verlangt die Familie die Löschung, ist nach der Bestätigung sofort alles weg. Beide Fristen stellt der Admin ein, auch für ein einzelnes Kind ([0034](entscheidungen/0034-papierkorb.md)).
- **31.12. (Aktionstag, Neues, Schnellzugriffe):** Am Tag der Aktion steht oben auf ihrer Seite, was gerade dran ist. Nach einem Update kommt einmal ein kleiner Hinweis „Neues in der App“. Wer mag, sucht sich vier Schnellzugriffe aus ([0033](entscheidungen/0033-aktionstag-neues-schnellzugriffe.md)).
- **31.12. (Geschwister gemeinsam anmelden):** Beim Anmelden zu einer Aktion hakt man weitere eigene Kinder gleich mit an. Vorher steht da, wer beim letzten Platz auf die Warteliste kommt und bei wem die Notfallkarte fehlt ([0016](entscheidungen/0016-anmeldungen.md)).
- **31.12. (Teilen):** Aktionen und Termine lassen sich als Text weiterschicken, bei Aktionen mit Link. Kindernamen, Hinweise und Extra-Dienste der Minis bleiben draußen.
- **30.12. (Lange Formulare in Teilen):** Aktion, Rezept, Spiel, Gruppenstunde und Spielgeschichte legt man Teil für Teil an, mit Vorschau am Schluss. Angefangenes bleibt 14 Tage am Gerät. Eine Aktion lässt sich aus einer früheren übernehmen ([0032](entscheidungen/0032-formulare-in-teilen.md)).
- **30.12. (Als Elternteil ansehen):** Die Leitung sieht die App wie Eltern einer Gruppe, mit einem Beispielkind und nur zum Schauen. Einstieg im Profilmenü, bei Aktionen und bei verschickten Briefen ([0031](entscheidungen/0031-elternansicht.md)).
- **30.12. (Gruppen und Material):** Ein Admin teilt sich selbst Gruppen und Minis zu, auch der Ursprungs-Admin. Die Materialkiste steht im Überblick jeder Gruppe, und man wählt, ob etwas einer Gruppe oder der ganzen Pfarre gehört.
- **28.12. (Suche):** Im Kopf jeder Seite findet man Seiten, Termine, Aktionen, Infos und Briefe, Alben und Ideen, die Leitung dazu Kinder, Werkzeuge und Rezepte. Am PC auch mit Strg + K. Das Suchwort bleibt am Gerät ([0030](entscheidungen/0030-suche.md)).
- **28.12. (Fotos und Anhänge):** Alben nehmen echte Fotos auf, mit Freigabe, Foto-Zustimmung der Familie (oder vom Zettel) und öffentlicher Seite für Besucher. Am Anfang ist das ausgeschaltet, ein Admin schaltet es nach dem Okay des Datenschutzreferats ein. Dazu Anhänge mit Vorlagen und eigene Bilder in der Ideenkiste ([0029](entscheidungen/0029-fotos-und-anhaenge.md)).
- **27.12. (Rezepte):** Beim Bearbeiten steht neben der Zahl eine freie Einheit („Vorlage ergibt“: Personen, Stück, Blech …), die Personen dazu schätzt die App aus dem Gewicht der Zutaten. Die Suche zeigt Treffer im Namen vor Treffern in den Zutaten, große Sammlungen haben Suche und Seiten, der Import erkennt mehr Schreibweisen.
- **27.12. (Eigene Bilder):** Aktionen, Alben und Fundstücke nehmen im echten Konto ein eigenes Bild: hineinziehen, auswählen, einfügen oder fotografieren. Alle Dateifelder der App haben dieselbe Ablagefläche ([0028](entscheidungen/0028-eigene-bilder.md)).
- **27.12. (Protokoll):** Admin und Verantwortliche sehen auch im echten Betrieb, wer wann was bei wem gemacht hat, mit Filtern nach Person, Kind, Gruppe und Zeitraum. Der Server hält jetzt auch Gruppen, Einladungen und Löschungen fest ([0027](entscheidungen/0027-protokoll.md)).
- **27.12. (Feedback):** Rückmeldungen aus echten Konten kommen bei Admin und Verantwortlichen an, unter „Verwaltung“ und „Bitte erledigen“ ([0026](entscheidungen/0026-feedback.md)).
- **27.12. (Neue Version):** Die Meldung erscheint nur noch, wenn die offene Seite wirklich alt ist, und einmal „Aktualisieren“ genügt.
- **27.12. (Archiv):** Familien sehen ihre vergangenen Aktionen, alte Infos und was sie im Fundbüro abgeholt haben. Fundstücke, die seit über einem Jahr niemand vermisst, findet die Leitung im Archiv als „noch da“. Namen verschwinden nach einem Jahr ([0025](entscheidungen/0025-archiv.md)).
- **27.12. (Galerie):** Die Leitung legt Alben an, am besten gleich zu einer Aktion. „Nur wer dabei war“ stimmt jetzt wirklich: Der Server schaut nach, wer einen festen Platz hatte. Fotos folgen mit den Dateien ([0024](entscheidungen/0024-galerie.md)).
- **27.12. (Fundbüro):** Das Fundbüro läuft im echten Betrieb. Alle sehen, ob sich schon jemand gemeldet hat, den Namen sieht nur die Leitung ([0023](entscheidungen/0023-fundbuero.md)).

Älteres: [Dezember 2026](archiv/verlauf/dezember-2026.md) und das übrige [Archiv](archiv/verlauf/).

## Als Nächstes

1. **Übrige Bereiche an den Server anschließen**, der Reihe nach: der Rest der Verwaltung (Einteilung auf Zeit). Dabei wird der Code des Bereichs gleich aufgeräumt.
2. **Bedienung:** ganz am Schluss alle Ansichten am Handy noch einmal verbessern.
3. **E-Mails** ([backend.md](backend.md)).
4. **Sicherheitsdurchgang vor echten Daten** ([backend.md](backend.md)), dazu mindestens zwei Admins.
5. **Organisatorisch (Phase 0)** und Rechtstexte (#39): macht die Projektleitung, unabhängig vom Programmieren.

## Offene Fragen an die Projektleitung

- Keine. (11.12.: Das Jungschar-Zeichen bleibt vorerst im Repository, bis die Abstimmung mit der KJS erfolgt ist, E8.)

## Jährlich

- **OÖ-Ferien:** Die App rechnet sie nach dem Schulzeitgesetz selbst aus. Sobald das BMB das neue Schuljahr veröffentlicht (für 2027/28 noch nicht, Stand 11.12.2026), in `apps/web` `npm run ferien:abgleich` laufen lassen; bei einer Abweichung `ooeFerienImSchuljahr` anpassen.

## Weitere Bausteine

- Impressum, Datenschutzinformation, Nutzungsbedingungen (#39): Die Seiten stehen, die Texte werden vor dem Go-live mit Pfarre und Datenschutzreferat abgestimmt.
- PWA: Grundgerüst steht (P9e2); offen sind Push und der Speicher für Server-Daten (#40, #38).
- Später, nach DSFA-Freigabe (Phase 2): Anmeldung mit Notfalldaten, Lager-Modus offline.
- Mögliche Erweiterungen aus dem Leitungsbereich: PDF-Export der Anmeldelisten.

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
    - private Schulungsunterlagen und der lokale Ordner `Spielideen/` (nie einchecken)
  - **Anleitungen gut strukturiert und verständlich,** damit sich alle auskennen, mit einem festen Aufbau für jedes Spiel: Worum geht's, Vorbereitung, Ablauf in Schritten, Regeln/Sonderfälle, Varianten, Material, Alter/Gruppe/Dauer. Heute: `ablauf` wird auf der Detailseite in Schritte zerlegt, dazu optional `regeln`, `varianten` (seit 8.12.) und `quelle`.
  - **Detailseite je Spiel** (`/spiele/[id]`, **seit #156 da**): Dort ist Platz für die volle Anleitung mit Schritten, Regeln, Varianten, Material, Anhängen und ggf. Illustration (Bildwelt aus dem Rework). Die Übersicht bleibt kompakt mit Karte bzw. Zeile und Link zur Detailseite statt Aufklappen.
  - **Anhänge:** Anleitungen zusätzlich als PDF oder andere Datei anhängen, auch offizielle Anleitungen. Das braucht das Backend (R2), Upload-Grenzen, Dateitypen und eine Sicherheitsprüfung (offen wie bei den Termin-Anhängen, Rework-Brief §18). Fremde Dokumente möglichst als Link anhängen, Dateien nur mit Erlaubnis bzw. eigene.
  - **Eigener Bereich Basteln:** seit 1.1.2027 als Reiter der Ideenkiste (`/basteln`), mit Filter „Auch daheim“.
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
