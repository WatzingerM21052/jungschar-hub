# Projektstand & Übergabe

**Stand:** 30. Oktober 2026 · nach Paket 7 · `main` = live · **Gruppen und Kinder verwalten ist fertig (Pakete 1–7). Als Nächstes: „GL zugleich Elternteil“ (siehe §0)**

Dieses Dokument ist der Einstieg für jede neue Arbeitssitzung: Was gibt es, wie läuft es, worauf muss man achten, was kommt als Nächstes.

---

## 0. ⚠️ Hier weitermachen (Übergabe 30. Oktober 2026)

**Die UX-Überarbeitung ist fertig** (PR #51–#58).
- **Spezifikation:** [docs/superpowers/specs/2026-10-14-ux-ueberarbeitung-design.md](superpowers/specs/2026-10-14-ux-ueberarbeitung-design.md)
- **Plan mit allen Paketen:** [docs/superpowers/plans/2026-10-16-ux-ueberarbeitung.md](superpowers/plans/2026-10-16-ux-ueberarbeitung.md)

**Aktuelle Aufgabe: Gruppen und Kinder verwalten** (gemeinsam entworfen am 17. Oktober 2026):
- **Spezifikation:** [docs/superpowers/specs/2026-10-17-gruppen-und-kinder-verwalten-design.md](superpowers/specs/2026-10-17-gruppen-und-kinder-verwalten-design.md). Dort stehen alle Entscheidungen: Rollen GL, Jungschar-Verantwortliche, Admin und Ursprungs-Admin, Stammblatt, Löschen mit Papierkorb, Protokoll, Regeln ab 14.
- **Fahrplan mit allen Paketen:** [docs/superpowers/plans/2026-10-17-gruppen-kinder-paket-1-fundament.md](superpowers/plans/2026-10-17-gruppen-kinder-paket-1-fundament.md). Jedes Paket bekommt seinen Detailplan erst nach dem Merge des vorherigen.
- **Paket 1 (Fundament) erledigt:**
  - Kinder, Gruppen und Personen sind eine Quelle im Zustand (`demo.kinder`, `demo.gruppen`, `demo.personen`, `demo.ichId`).
  - Die Sichtbarkeitsregel steht in `lib/verwaltung/rechte.ts`.
  - Das Protokoll speichert Namen und Gruppen zum Zeitpunkt des Eintrags.
  - Der Kontowechsel kennt zusätzlich Jungschar-Verantwortliche*r (Theresa) und Admin (Johanna).
- **Paket 1b (Test-Anmeldung) erledigt:**
  - Die App startet auf `/anmelden` mit Knöpfen je Rolle: Elternteil, Jugendliche*r, Leiter*in Katrin (Füchse), Leiter*in Sarah (Wichtel), Jungschar-Verantwortliche*r, Admin. „Mitglied ab 18“ ist ausgegraut und kommt mit Paket 4.
  - Die Anmeldung steht im `sessionStorage` (`lib/demo/anmeldung.ts`, `lib/demo/sitzung.svelte.ts`) und übersteht ein Neuladen.
  - Ein Wächter in `routes/+layout.ts` und ein Schutz in `routes/+layout.svelte` leiten Abgemeldete zur Anmeldung. Ohne Anmeldung offen sind nur `/anmelden` und `/hilfe` (`lib/demo/freieSeiten.ts`). Hilfe zeigt Abgemeldeten einen schlanken Rahmen ohne Menü.
  - „Abmelden“ steht unter dem Kontowechsel. Der Kontowechsel bleibt als Abkürzung.
  - **E2E-Tests:** `test`/`expect` kommen aus `lib/e2e-hilfen.ts` (jede Seite startet als Elternteil). Tests der Anmeldung selbst nutzen `@playwright/test` direkt.
- **Für Paket 4 vorgemerkt:**
  - Eltern-, Jugend- und Mitglied-Konten brauchen eine eigene Kennung. Heute bleibt `demo.ichId` die zuletzt gewählte Leitungsperson.
  - Wer angemeldet ist und `/anmelden` öffnet, sieht keinen Hinweis darauf.
- **Paket 2 (Stammblatt) erledigt:**
  - `/leitung/gruppe/[kind]` ist das Stammblatt.
    - **Handy:** Abschnitte zum Aufklappen, ✓/✕-Raster für die Erlaubnisse, Abenteuer-Pass als Ausweis-Karte mit Datum und Anlass je Abzeichen.
    - **PC:** links die Kinderliste, rechts die Sprungmarken. Die Notfallkarte bleibt zugeklappt.
  - Datenmodell `Kind` mit Stammdaten (Geburtsdatum optional), Erlaubnissen, Abholung, Notfallkarte mit zwei Kontakten, Hinweis für die Leitung und Vorschlägen (`lib/verwaltung/modell.ts`, Hilfen in `lib/verwaltung/stammblatt.ts`). Abzeichen speichern ein Datum.
  - Die GL kann den Hinweis bearbeiten (höchstens 200 Zeichen) und Vorschläge zu Allergien und Erlaubnissen machen.
    - Ein Vorschlag gilt sofort und merkt sich den alten Wert (`vorher`), damit die Eltern ihn ablehnen können.
    - Ein Vorschlag, der nichts ändert, wird nicht angelegt.
  - Protokoll: Notfallkarte und Abholung werden einmal pro Besuch protokolliert (Browser-Test `protokoll.svelte.spec.ts`), dazu Hinweis und Vorschlag. Allergie-Namen sind vor dem Aufklappen sichtbar (Entscheidung 18.10., Prüfliste V11).
  - CI führt jetzt auch die Browser-Komponententests aus (`--project client`).
- **Paket 3 (Gruppe verwalten) erledigt:**
  - Gruppen-IDs sind zur Laufzeit offen; Namen und Marken kommen aus dem Zustand (`lib/demo/gruppenNamen.svelte.ts`).
  - Auf der Gruppenseite gibt es den Teil „Aufnehmen“:
    - Kind anlegen mit Einladungs-Link (14 Tage gültig)
    - Gruppen-Code (14 Tage gültig, ein neuer Code ersetzt den alten)
    - wartende Anmeldungen bestätigen oder ablehnen
    - Wechsel-Anfragen: Die neue Gruppenleitung sieht nur Vorname, Nachnamen-Initial und Alter und nimmt an oder lehnt ab.
  - Gruppe bearbeiten.
  - Im Stammblatt gibt es ein ⋯-Menü: wechseln, Einladungs-Link, aus der Gruppe nehmen, „nicht mehr dabei“. „Nicht mehr dabei“ sperrt das Kind und erzeugt eine Löschanfrage, gelöscht wird nichts.
  - „Nicht zugeordnet“ ist eine Liste (keine Gruppe) für Verantwortliche und Admin. Dort lässt sich ein Kind mit „Einer Gruppe zuordnen…“ wieder unterbringen.
  - Jahreswechsel-Ansicht: Die Erinnerung kommt im September und Oktober, die Ansicht ist jederzeit über „Kinder“ erreichbar.
  - Unter „Bitte erledigen“ stehen jetzt auch Anmeldungen, Wechsel und der Jahreswechsel, jeweils für die eigenen Gruppen.
  - Startdaten:
    - Gruppe Adler (Maria, 11–13 Jahre)
    - Felix ist 11 und damit ein Fall für den Jahreswechsel.
    - Mia wartet als Anmeldung.
    - Ida soll zu den Füchsen wechseln, die Anfrage ist überfällig.
    - Die Daten funktionieren für jeden Stichtag von Oktober bis Dezember.
- **Paket 4 (Mein Kind) erledigt:**
  - **Konten:** Eltern-, Jugend- und Mitglieds-Konten stehen in `demo.konten` und `demo.kontoId`. `demo.ichId` bleibt die Leitungsperson.
    - Familie Berger hat Lena und Jonas, Familie Mayr hat Sophie (15, eigenes Konto), Familie Hofer hat Mia.
    - Elias (19) ist Mitglied ab 18. „Mitglied ab 18“ ist in der Test-Anmeldung freigeschaltet.
  - `familie.svelte.ts` wird aus `demo.kinder` abgeleitet. Für Kinder gibt es keine zweite Datenquelle mehr.
  - **Seite „Meine Kinder“ bzw. „Meine Daten“** (`/mehr/kinder`, `/mehr/kinder/[kind]`): Bei den Eltern steht der Eintrag in der Gruppe „Familie“, bei Jugendlichen und Mitgliedern am PC in der Gruppe „Ich“, am Handy unter „Mehr“.
    - Stammblatt ausfüllen und bearbeiten.
    - Einwilligung beim ersten Mal: Datenschutzinfo ist Pflicht, Gesundheitsdaten und Fotos sind freiwillig.
    - Widerruf der Gesundheitsdaten erst nach den angemeldeten Aktionen. Die Leitung sieht „✎ Widerruf läuft bis …“.
    - Widerruf der Fotos gilt sofort.
    - Vorschläge der Leitung: „Passt so“ oder „Stimmt nicht“. Bei „Stimmt nicht“ kommt der alte Wert zurück.
    - Zweites Elternteil einladen, Löschung beantragen (es wird nichts automatisch gelöscht).
  - **Rechte** (Regeln in `lib/verwaltung/einwilligung.ts`: `elternDuerfen`, `selbstDarf`, `mitgliedEntscheidetSelbst`):
    - **Unter 14:** Die Eltern dürfen alles.
    - **14–17:** Erlaubnisse und Einwilligungen bleiben bei den Eltern. Die Jugendlichen pflegen Stammdaten, Abholung und Notfallkarte und wählen, ob die Eltern „Alles“ oder „Nur Zustimmungen“ sehen. Fotos brauchen beide Zustimmungen.
    - **Ab 18:** Das Mitglied entscheidet allein.
  - **Kind anmelden** (`/mehr/kinder/anmelden`): Mit dem Gruppen-Code entsteht eine Anmeldung, die auf die Gruppenleitung wartet. Bestätigt sie, wird das Kind mit dem Eltern-Konto verbunden. Eine Einladung lässt sich als Link oder Code einmal einlösen. Codes einlösen dürfen nur Eltern-Konten.
  - **Startseite der Familie:** „Daten noch aktuell?“ (im September und Oktober) und „Vorschlag zu bestätigen“.
  - **Datenschutz:** Gesundheitsdaten (Allergien, Ernährung) erscheinen überall nur mit gültiger Einwilligung, auch in der Küche und in den Gruppenlisten.
  - **„Nicht mehr dabei“:** Bei mehreren Gruppen nimmt es das Kind nur aus dieser Gruppe (Entscheidung vom 18.10.). Gesperrt wird es und eine Löschanfrage entsteht erst, wenn keine Gruppe mehr übrig ist.
- **Paket 5a (Verwaltung: Gruppen, Leitung, Löschen) erledigt** (Plan `docs/superpowers/plans/2026-10-19-gruppen-kinder-paket-5a-verwaltung.md`):
  - **Rollen als Positivliste:** `istVerwaltung`/`istAdmin` in `lib/verwaltung/rechte.ts`. Eine unbekannte Stufe sieht nur die eigenen Gruppen. Wer keine Leitungsrolle mehr hat, sieht im Leitungsraum nur „Kein Zugriff“ (`routes/leitung/+layout.svelte`).
  - **Aktionen** in `lib/demo/verwaltungAktionen.svelte.ts`, reine Fristen-Regeln in `lib/verwaltung/loeschen.ts`. Jede Aktion prüft die Rolle selbst, die Oberfläche blendet nur zusätzlich aus.
  - **Seite `/leitung/verwaltung`** (Karte „Verwaltung“ im Leitungsraum, nur für Verantwortliche und Admin), Teile Gruppen · Leitung · Anfragen · Papierkorb:
    - Gruppen anlegen, leere löschen, Gruppen mit Kindern auflösen (Anfrage an den Admin mit einer Wahl: verschieben, herausnehmen, „nicht mehr dabei“; der Admin löst direkt auf). Massen-Löschung samt Kindern nur durch den Admin, mit Gruppennamen und erneuter Anmeldung (simuliert).
    - Personen hinzufügen, GL einer Gruppe zuweisen oder herausnehmen, Rolle nehmen. Nur der Admin macht jemanden zur Verantwortlichen oder zurück zur GL.
    - Löschanfragen löschen oder ablehnen (Eltern-Antrag nur mit Begründung 10–300 Zeichen, „nicht mehr dabei“ mit „Doch behalten“). Überfällig nach 14 Tagen, DSGVO-Frist 1 Monat.
    - Papierkorb 30 Tage, Wiederherstellen nur der Admin.
  - **„Bitte erledigen“** zeigt Verantwortlichen und Admin Löschanfragen, überfällige Eltern-Anträge, Auflösungen (Admin) und Hinweise zu Massen-Löschungen, auch ohne eigene Gruppe.
  - Im Stammblatt gibt es für die Verwaltung „Löschen…“. Die Eltern sehen eine Ablehnung mit Begründung und dem Hinweis auf Beschwerde und Rechtsweg, bei offener Anfrage den Link „Abenteuer-Pass vorher sichern“.
  - Eine GL ohne Gruppe sieht „Noch keine Gruppe“. Kennungen gelöschter Gruppen werden nicht neu vergeben, solange der Papierkorb oder ein offener Wechsel darauf zeigt.
  - **Startdaten:** Max Eder (Wichtel, Familie Eder) hat einen Löschantrag der Eltern vom 20.09., für jeden Stichtag überfällig. Der Papierkorb startet leer.
  - **Entschieden am 23.10.:** Einladungen eines Kindes kommen beim Wiederherstellen nur zurück, wenn das Kind noch in einer bestehenden Gruppe ist.
  - Neue Punkte in der Prüfliste: V15–V20.
- **Paket 5b erledigt** (Plan `docs/superpowers/plans/2026-10-23-gruppen-kinder-paket-5b-verwaltung.md`, Entscheidungen vom 23./24.10.):
  - **Ohne Eltern-Konto und Papier-Erklärungen** (`lib/verwaltung/papier.ts`, `lib/demo/papierAktionen.svelte.ts`):
    - Der Admin schaltet „Ohne Eltern-Konto“ ein. Dann pflegt die GL der Gruppe das Stammblatt.
    - Zustimmungen kommen als Erklärung, die GL und Verwaltung hochladen. Die Zustimmung steht in den normalen Einwilligungsfeldern, mit Quelle in `einwilligung.papier`.
    - Wer hochgeladen hat, darf die eigene Datei 7 Tage lang korrigieren, die Verwaltung immer.
    - Sobald Eltern sich verbinden, übernehmen sie.
  - **Rechte einschränken** (`GlRecht`, `hatGlRecht`, Wächter `glRechtFehlt` in `zustand.svelte.ts`, `lib/demo/rechteAktionen.svelte.ts`):
    - Der Admin nimmt einzelne GL-Aktionen weg, die Person erscheint dann als „GL (eingeschränkt)“.
    - Gesperrte Knöpfe sind ausgeblendet, die Verwaltung wird nie blockiert.
  - **Einteilung auf Zeit** (`lib/demo/einteilungAktionen.svelte.ts`):
    - Die Verwaltung teilt eine GL für eine Aktion (`termine` mit `fuer`) ein.
    - Die GL sieht diese Kinder nur während der Aktion, auf der Gruppenseite unter „Für Aktionen eingeteilt“.
  - **Hinweise** (`lib/verwaltung/hinweise.ts`, `lib/demo/hinweisAktionen.svelte.ts`):
    - „Seit 3 Monaten ohne Gruppe“ (Feld `ohneGruppeSeit`) und „volljährig ohne eigenes Konto“ erscheinen in „Bitte erledigen“ und unter Anfragen → Hinweise. Sie zählen nicht in „Anfragen ({n})“.
    - „Trennen“ erzeugt einen Link. Die Eltern-Konten werden erst beim Einlösen getrennt, offene Eltern-Links verfallen.
    - Die Eltern sehen ab dem 18. Geburtstag einen Hinweis.
  - **Sicherere Varianten (Controller-Entscheidung, User bestätigen lassen):** Volljährige mit eigenem Konto bekommen keine neuen Eltern-Links und keine Papier-Erklärungen.
  - **Startdaten:**
    - Noah Steiner (Wichtel, ohne Eltern-Konto)
    - Paul Wagner (ohne Gruppe seit 15.06., Familie Wagner)
    - Hannah Leitner (Minis, 18 seit 10.03.2026, ohne eigenes Konto, Familie Leitner)
  - Prüfliste: V9 aktualisiert, neu V21–V24.
  - **E2E und Datum:** E2E laufen mit dem echten Datum (`demoStichtag`). Neue Tests legen ihre Termine selbst an.
  - **Gruppen-Bezug:** GL-Aktionen (Vorschlag, Hinweis, Abzeichen, Einladung, Herausnehmen, Wechsel, „nicht mehr dabei“) prüfen jetzt in der Logik, ob die Person die betreffende Gruppe leitet (`leitetGruppeVon`). Eine nur eingeteilte GL darf ansehen, nicht schreiben. `kindZuordnen` darf nur die Verwaltung.
  - **Fürs Backend #38 vorgemerkt:**
    - GL-Aktionen verlangen dort ausdrücklich die Leitungsrolle. In der Testversion greifen die Wächter nur in der Leitungsansicht.
    - Das Protokoll `einteilung-entfernt` beim Stufenwechsel soll die Aktion nennen.
  - **Für die Design-Runde:**
    - ein Satz für eingeteilte GL, warum sie nur ansehen kann
    - deutscher Datei-Auswahl-Knopf statt „Choose File“
    - der Aufnehmen-Teil einer eingeschränkten GL zeigt den Hinweis „nicht freigeschaltet“ teils mehrfach
- **Paket 5c erledigt** (Plan `docs/superpowers/plans/2026-10-24-gruppen-kinder-paket-5c-einteilung-team.md`, Entscheidungen vom 24.10.):
  - **Eingeteilte GL arbeiten im Team mit** (Regel `teamDarfKind` in `rechte.ts`): Vorschläge, Hinweis für die Leitung, Abzeichen vergeben und Anwesenheit bei der Aktion. Abzeichen entfernen, Herausnehmen, Wechsel, Einladungen und Papier bleiben bei der eigenen GL.
  - Im Stammblatt steht für sie: „Du bist für {Aktion} eingeteilt und kannst bis {bis} mithelfen.“
  - **Vorlauf** beim Einteilen: 0–30 Tage, Standard 7.
  - **Testdaten:** fünf weitere Eltern-Konten (Huber, Pichler, Moser, Gruber, Lang), ohne Knopf in der Test-Anmeldung.
- **Paket 5d erledigt** (Plan `docs/superpowers/plans/2026-10-24-gruppen-kinder-paket-5d-eltern-info-papier.md`, Entscheidungen vom 24.10.):
  - **Eltern informiert halten** (`lib/verwaltung/infoEltern.ts`, `lib/demo/infoElternAktionen.svelte.ts`):
    - Ein volljähriges Mitglied mit eigenem Konto erzeugt unter „Meine Daten“ einen Link für seine Eltern. Es wählt, was sie sehen: Termine und Aktionen immer, Pass und Notfallkarte nur nach Wahl. Es wählt auch, ob sie eine Anmerkung schreiben dürfen.
    - Die Kopplung steht in `kind.infoEltern`, **nicht** in `kind.eltern`. Gekoppelte Eltern haben keine Eltern-Rechte. Sie sehen nur die Seite `/mehr/kinder/info/[kind]`, und auf Startseite und Kalender erscheint das Mitglied bei ihnen nicht.
    - Die Leitung sieht die Anmerkung im Stammblatt.
  - **Papier für Erwachsene** ist wieder erlaubt.
    - Ein Widerruf bleibt beim Dokument sichtbar, mit Herkunft: selbst, Eltern in der App oder auf Papier.
    - Für alle gilt: Nach einem Widerruf zählt nur eine Erklärung, die später unterschrieben wurde (`papierVorWiderruf`).
  - **Startdaten:** Elias ist mit Familie Pichler gekoppelt (Pass sichtbar, mit einer Anmerkung).
  - Prüfliste: V9 und V23 aktualisiert, neu V25.
- **Paket 6 erledigt** (Plan `docs/superpowers/plans/2026-10-25-gruppen-kinder-paket-6-protokoll.md`, Entscheidungen vom 25.10.):
  - **Bestätigt am 25.10.:** Eine nur eingeteilte GL schlägt bei Kindern ohne Eltern-Konto nur Allergien vor (5c). Bei Erwachsenen zählt eine Papier-Erklärung „Fotos“ als eigene Zustimmung (5d).
  - **Seite `/leitung/verwaltung/protokoll`** (nur Verwaltung, Link im Kopf der Verwaltung und „Protokoll ansehen“ im ⋯-Menü des Stammblatts):
    - Zeitleiste nach Tagen. Routine derselben Person, Aktion und desselben Tages wird gebündelt und lässt sich aufklappen. Heikle Aktionen stehen einzeln mit der Marke „Heikel“.
    - Filter Person, Kind, Gruppe, Zeitraum (7 Tage, 30 Tage, 1 Jahr, Standard 1 Jahr) und „Nur heikle Aktionen“. Die Filter stehen in der URL.
    - Auch das Ansehen wird protokolliert, einmal pro Besuch und je neu gewähltem Kind.
  - **Regeln** in `lib/verwaltung/protokoll.ts` (Sätze, Filter, Bündel, Fristen), Aktionen in `lib/demo/protokollAktionen.svelte.ts`. Jeder Eintrag speichert jetzt auch den Gruppennamen als Schnappschuss (`gruppeName`).
  - **Kind-Protokoll:** Mit Kind-Filter zeigt die Seite alle Einträge zum Kind, auch aus dem Archiv.
    - „Für die Familie freigeben…“ je Konto (`kind.protokollFreigabe`). Ob ein Konto sehen darf, wird bei jedem Lesen geprüft (`kontoDarfKindProtokoll`): nie gekoppelte Info-Eltern, ab 18 mit eigenem Konto nur das eigene Konto, bei 14–17 mit „Nur Zustimmungen“ nicht die Eltern.
    - Die Familie sieht den Abschnitt „Protokoll“ unter `/mehr/kinder/[kind]`.
    - „Als PDF herunterladen“ erzeugt eine echte Datei (`jspdf`, erst bei Bedarf geladen). Eine Mail geht nicht hinaus.
  - **Fristen** in Kalenderjahren: 1 Jahr live, danach Archiv, nach 4 Jahren löschbar. Der Admin lädt das Archiv als JSON herunter, inklusive der löschbaren Einträge, und löscht nach Rückfrage. Das setzt nur `demo.protokollArchivGeloeschtBis`, kein Eintrag wird verändert. „Bitte erledigen“ zeigt dem Admin den Hinweis.
  - **Startdaten:** fester Verlauf `lib/demo/protokollStart.ts` (live, Archiv, löschbar, für jeden Stichtag 13.10.–12.12.), getrennt von `demo.protokoll`, das weiter leer startet.
  - Beim Auflösen mit „verschieben“ bekommt jetzt jedes Kind die Einträge „aus der Gruppe genommen“ und „Wechsel vorgeschlagen“.
  - Prüfliste: V8 aktualisiert, neu V26.
  - **Offen, klein:** „Gruppe bearbeitet“ zeigt im Schnappschuss den neuen Namen, Löschfälle den alten. Gesperrte Kinder haben kein ⋯-Menü und damit kein „Protokoll ansehen“, der Weg geht über den Kind-Filter. Die Uhrzeiten der Startdaten hängen von der Zeitzone ab.
  - **Fürs Backend #38:** Beim PDF wird `kind-protokoll-geschickt` vor dem Erzeugen der Datei protokolliert. Scheitert das Erzeugen, steht der Eintrag trotzdem da. Im Backend erst erzeugen bzw. verschicken, dann protokollieren.
- **Paket 7 erledigt** (Plan `docs/superpowers/plans/2026-10-25-gruppen-kinder-paket-7-admin-uebergabe.md`, Spezifikation §1.2):
  - **Entscheidungen vom 25.10.:** Eine Verantwortliche beantragt, eine **zweite, andere** bestätigt. Erst dann laufen 14 Tage Frist, der Admin wird benachrichtigt. Ohne Bestätigung verfällt der Entwurf nach 7 Tagen. Zielperson ist nur, wer schon Verantwortliche ist (darf eine der beiden sein).
  - **Controller-Entscheidungen, noch vom Projektinitiator zu bestätigen:** Widersprechen darf jeder Admin. Nach Fristablauf ohne Widerspruch vollzieht das System den Antrag beim nächsten Laden des Leitungsraums (Protokoll: „Jungschar-Hub (Frist abgelaufen)“, im Backend ein zeitgesteuerter Job). Die 90-Tage-Sperre gilt für das Paar, egal in welcher Reihenfolge; der Admin kann sie aufheben und beiden wahlweise die Rolle nehmen (werden GL). Der Ursprungs-Admin kann andere Admins herabstufen und die Ursprungs-Rolle weitergeben (Name abtippen); es gibt immer genau einen.
  - **Regeln** in `lib/verwaltung/uebergabe.ts`, Aktionen in `lib/demo/uebergabeAktionen.svelte.ts`, Zustand `demo.uebergaben` (startet leer, erledigte Anträge bleiben als Grundlage der Sperre). `uebergabenPruefen` läuft ohne Rollenprüfung nur im Leitungs-Layout (`untrack`), als Ersatz für den Systemjob. Rolle nehmen oder Herabstufen einer beteiligten Person zieht einen offenen Antrag zurück; der Vollzug prüft zusätzlich Ziel, Antragstellerin und Bestätigerin.
  - **Oberfläche:** Abschnitt „Admin-Übergabe“ unter Verwaltung → Anfragen (Zeitleiste mit Mail-Hinweisen Tag 1/7/13, Testversion verschickt nichts), großer Hinweis oben im Leitungsraum für Admins (`role="alert"` nur beim ersten Erscheinen je Tab), Einträge in „Bitte erledigen“, „Ursprungs-Admin“ mit ⓘ und ⋯-Aktionen im Teil „Leitung“.
  - **Startdaten:** zweite Verantwortliche **Veronika** (`p-veronika`) mit eigenem Konto und Knopf in der Test-Anmeldung. E2E wählen Theresa daher mit `/Theresa/`.
  - Prüfliste: neu V27.
  - **Offen, klein (aus dem Review):** Stuft ein Admin eine Antragstellerin herab, steht im Protokoll „… hat den Antrag zurückgezogen“, ein eigener Satz wäre klarer. „zur Verantwortlichen“ im Protokoll nicht gegendert. Admins sehen einen Entwurf schon vor der Bestätigung (Zähler, Kachel), **mit dem Projektinitiator klären**. Widersprechen/Zurückziehen prüfen nicht, ob die Frist schon um ist (offener Tab über den Vollzugstag), im Backend serverseitig prüfen.
- **Testtermine (PR #74, 30.10.):** Pfarrgottesdienste und Gruppenstunden der Füchse reichen jetzt bis nach dem 12.12. Vorher scheiterten ab dem 26.10. Kalender-Tests auch auf `main`. Beim Ergänzen von Startdaten immer gegen das Ende des Prüffensters (12.12.) prüfen, nicht nur gegen heute.
- **Bekannt unzuverlässig:** `protokoll.e2e.ts` „Kind-Protokoll: freigeben…“ (Klick auf Lena landet manchmal nicht im Stammblatt), auch auf `main`; CI fängt es mit Wiederholungen ab.
- **Als Nächstes:** „Gruppenleitung zugleich Elternteil“ (unten), danach Design-Runde, dann Backend #38.
- **Für später (Wunsch vom 25.10.): Alles, was man hinzufügt, muss man auch wieder entfernen können.** Es kann immer etwas versehentlich angekreuzt werden. Prüfen und vervollständigen:
  - Abzeichen auf der Ausweis-Karte bzw. im Pass entfernen. Die eigene GL kann das heute, eine eingeteilte GL kann ihre eigenen Vergaben bei der Aktion nicht zurücknehmen.
  - Anwesenheit abwählen, auch nach „Alle da“ und bei Aktionen.
  - Weitere Stellen, an denen nur Hinzufügen geht.
  - Entfernen immer protokollieren. Rückgängig ist besser als Rückfrage, wo es nur einen selbst betrifft.
- **Für später:** mehrere Jungscharen aus verschiedenen Orten. Heute gibt es nur Gruppen einer Jungschar, dann müssen Sicht und Teamarbeit je Jungschar getrennt werden.
- **Eigener Punkt vor Backend #38: Gruppenleitung zugleich Elternteil** (Entscheidung 23.10., Prüfliste V20):
  - Ein Konto mit mehreren Rollen: Leitungsraum und „Meine Kinder“ stehen nebeneinander, es gibt keinen Umschalter. Die Rechte addieren sich nie zu mehr als der Summe.
  - Am eigenen Kind ändert die Person, was Eltern zusteht (Einwilligungen, Notfallkarte), nur über „Meine Kinder“, damit das Protokoll die Rolle trennt. Am eigenen Kind gibt es keine GL-Vorschläge.
  - „Rolle nehmen“ entfernt nur die Leitungsrolle. Das Eltern-Konto und die Verbindung zum Kind bleiben. Löschen auf der einen Seite reißt die andere nicht mit.
- **Offene Kleinigkeiten aus den Reviews von 5a** (für die Design-Runde oder 5b): Fokus nach „Erneut anmelden“, Zeichenzähler ohne `aria-live`, „Aus {Gruppe} nehmen“ und „Zurückziehen“ ohne Rückfrage, doppelte Hilfetexte zwischen `GruppeAufloesen` und `AnfragenBearbeiten`, `verwaltungAktionen.svelte.ts` (über 650 Zeilen) bei weiterem Wachstum aufteilen, am Handy ist der Reiter „Papierkorb“ im Umschalter der Verwaltung angeschnitten.
- **Design-Runde** (Wünsche vom 19.10.):
  - Mehr mit Dialogen arbeiten. Icon-Knöpfe und ein „ⓘ“ mit Erklärung statt großer Knöpfe.
  - Jede Bezeichnung ohne Vorwissen verständlich, z. B. nicht nur „Erlaubnisse: Kleingruppe“.
  - Kompakter und übersichtlicher, jugendfreundlich und freundlich für Eltern, die mit Technik wenig zu tun haben.
  - Dazu: die Foto-Karte in den Einstellungen (sechs Foto-Schalter aus dem Konzept) mit den Einwilligungen im Stammblatt zusammenführen, die Farbe der Füchse im Kalender.
- „wird protokolliert“ steht nirgends in der Oberfläche (Wunsch des Projektinitiators).

**Danach:**
1. Gemeinsame Design- und Struktur-Runde über alle Seiten, wenn das meiste an Funktionalität steht. Bekannt ist z. B. der doppelte Hinweis „Leitungsraum“ über dem Rücklink.
2. Backend #38 (siehe §5.2).

**Was die UX-Überarbeitung gebracht hat (Kurzfassung):**
- **Rahmen:**
  - Die Leisten sitzen bündig am Rand. Die Kopfleiste ist dunkel und zeigt die angemeldete Person mit Kreis-Initial.
  - Der Kontowechsel hat drei Rollen: Elternteil (Familie Berger), Jugendliche*r (Sophie, 15) und Leiter*in (Katrin).
- **Navigation:** für alle gleich. Die Leitung hat an erster Stelle **einen** Punkt „Leitungsraum“ statt einer eigenen Leiste (Wunsch vom 16. Oktober 2026).
- **Leitungsraum:**
  - Die Startseite zeigt „Bitte erledigen“, Bereichskarten mit Stand und Schnellwegen sowie die nächsten 7 Tage. Es gibt keine zweite Leiste.
  - **Gruppe:** Anwesenheit (sofort gespeichert), Kinder mit Kind-Detail (voller Name nur dort, Notfallkarte, Abzeichen entfernen) und Abzeichen vergeben.
  - **Planen:** Termine (Absage zurücknehmen, eigene löschen) und Infos (zurückziehen).
  - Minis und Aktionen wie bisher.
- **Kontenmodell:**
  - Lena (Füchse) und Jonas (Füchse + Minis) haben je eine Farbe. Die Kinder-Leiste filtert Startseite und Kalender.
  - Sophie (15) sieht nur Eigenes.
  - Gleiche Vornamen bekommen den Nachnamen-Initial („Anna B.“, „Anna K.“).
- **Startseite:**
  - „Als Nächstes“ (eine große Karte), „Bitte erledigen“ (nur Pflichten) und „Freiwillig“ (leiser).
  - Infos und Abenteuer-Pass stehen unter „Mehr“, am PC in der Seitengruppe „Familie“.
- **Rückgängig statt Rückfrage:**
  - Was nur einen selbst betrifft, passiert sofort, mit „Rückgängig“ in der Meldung.
  - Rückfragen gibt es nur noch, wenn andere betroffen sind: Info schicken oder zurückziehen, Termin anlegen, absagen, Absage zurücknehmen oder löschen, Tausch bestätigen oder ablehnen, Abzeichen vergeben oder entfernen, Galerie auf „Öffentlich“.
- **Knopf-Sprache:** `Knopf.svelte` (haupt/neben/leise/gefahr) und `MehrMenue.svelte` („⋯“ für seltene Aktionen).
  - Höchstens eine Hauptaktion pro Bereich.
  - Bereich heißt hier Seite bzw. Unter-Tab, nicht die einzelne Karte.

**Design-Entwürfe** (nur lokal, in `.gitignore`): `.superpowers/brainstorm/29890-1791987239/content/` (navigation, startseite, konten, rueckgaengig).
- Zum Ansehen per `python -m http.server` ausliefern, `file://` geht in Brave nicht.

---

## 1. Kurzfassung

- **Was ist das?** Eine mobile Web-App (PWA) für die Jungschar und die Minis der **Pfarre Hofkirchen an der Trattnach**. Später vielleicht ein Vorzeigemodell für die KJS OÖ.
- **Phase:** Phase 1 (MVP) wird gebaut, **ausschließlich mit Fantasiedaten**. Vor der öffentlichen Nutzung mit echten Daten braucht es die Freigabe von Pfarre und diözesanem Datenschutzreferat (Phase 0 als „Tor vor dem Go-live“).
- **Live (Testversion):** https://watzingerm21052.github.io/jungschar-hub/ (Suchmaschinen sind gesperrt)
- **Repo:** https://github.com/WatzingerM21052/jungschar-hub (privat)
- **Design-Leinwand:** https://claude.ai/artifact/B6EEaQAHWNFJB7TRVwYP1N (Runde 1: 15 Richtungen, Runde 2: R1–R5 + Farbtafel)
- **Konzept:** [docs/konzept/konzept-v2.md](konzept/konzept-v2.md) (Version 2.1)

---

## 2. Was fertig ist (Frontend, nur Fantasiedaten)

| Bereich | Pfad | Inhalt |
|---|---|---|
| Start | `/` | Begrüßung, Kinder-Leiste (Eltern), „Als Nächstes“, „Bitte erledigen“ (Mini-Dienst bestätigen, neue Info lesen), „Freiwillig“ (offene Anmeldungen) bzw. Tauschbörse (Jugendliche), Link zum Kalender |
| Kalender | `/kalender` | Liste nach Tagen oder Monatsansicht. Eltern filtern nach Kind, Jugendliche sehen nur Eigenes, die Leitung filtert nach Gruppe. Marken „Jonas · Minis“ mit Kreis-Initial. Hinweis zum Kalender-Abo |
| Aktionen | `/aktionen`, `/aktionen/[id]` | Status (offen / fast voll / Warteliste / beendet), Belegung, Detailseiten mit Ablauf und Mitbringliste. Statisch vorgerendert. Anmelde-Knöpfe je Konto (je Kind, „Mich“, Leitung → Anmeldeliste), zeigen nur einen Hinweis. |
| Minis | `/minis` | Meine Dienste (je Konto: Jonas bzw. Sophie) mit „Bin da“ und „Tausch anfragen“, Dienstplan, Tauschbörse („Ich kann übernehmen“), alles sofort mit Rückgängig. Glossar „Was ist was?“ |
| Hilfe & Kinderschutz | `/hilfe` | 147 und Notrufe **nur zum Lesen, ohne Anruf-Knopf und ohne tel:-Link** (Kinderschutz), Beratungsstellen laut KJS Linz, eigene Abschnitte für Kinder und Erwachsene |
| Spielesammlung | `/spiele` | 7 eigene Spiele, Suche, Filter nach Alter, Ort und Dauer |
| Fundbüro | `/fundbuero` | Nur Gegenstände. „Das gehört uns!“ sofort mit Rückgängig. Fundstücke bleiben, bis die Leitung sie über „⋯“ als abgeholt austrägt (sofort, mit Rückgängig). |
| Galerie | `/galerie` | Bewusst ohne Fotos. Die Leitung stellt die Sichtbarkeit direkt in der Albumkarte ein (4 Stufen), sofort mit Rückgängig, nur „Öffentlich“ mit Rückfrage. Fotos bleiben dauerhaft. |
| Leitungsraum | `/leitung`, `/leitung/gruppe`, `/leitung/gruppe/[kind]`, `/leitung/planen`, `/leitung/minis`, `/leitung/aktionen` (alte Pfade `/gruppen`, `/abzeichen`, `/termine`, `/info` leiten weiter) | Startseite mit „Bitte erledigen“, Bereichskarten und den nächsten 7 Tagen. **Gruppe:** Anwesenheit (sofort gespeichert, „Alle da“ mit Rückgängig), Kinder-Liste, Abzeichen vergeben. **Kind-Detail:** voller Name (nur hier), Abzeichen entfernen, Anwesenheitsquote, Notfallkarte (protokolliert). **Planen:** Termine (anlegen, absagen, Absage zurücknehmen, eigene löschen) und Infos (schicken, zurückziehen). **Minis:** Tausche bestätigen, Dienste einteilen (mit Rückgängig). **Aktionen:** Anmeldelisten und Küchenübersicht (Namen erst auf Nachfrage, protokolliert). |
| Mehr | `/mehr`, `/mehr/infos`, `/mehr/pass` | Kontowechsel, für Eltern Infos (mit „Neu“, öffnen = gelesen) und Abenteuer-Pass je Kind, Werkzeuge, Hilfe, Einstellungen |
| Einstellungen | `/einstellungen` | Familie, Benachrichtigungen, gestaffelte Foto-Zustimmungen F1–F6, Theme-Vorschau, Datenexport (deaktiviert) |

**Querschnitt:**
- **Navigation:**
  - Handy:
    - Kopfleiste bündig oben, dunkel, mit angemeldeter Person und Hilfe-Knopf.
    - Untere Leiste bündig unten mit genau 5 Punkten: Eltern und Jugendliche Start · Kalender · Aktionen · Minis · Mehr, die Leitung **Leitungsraum** · Kalender · Aktionen · Minis · Mehr.
  - PC ab 960 px: Seitenleiste bündig links (für Eltern mit Gruppe „Familie“), unten Kontowechsel, Hilfe & Kinderschutz und Einstellungen.
  - Logik in `lib/navigation.ts` (`hauptNavigation`, `seitenNavigation`, `mehrNavigation` je Rolle).
  - **Nie ein Menüpunkt pro Termin oder Aktion**, ein Test prüft das. **Keine zweite Navigationsleiste** innerhalb eines Bereichs.
- **Rückgängig statt Rückfrage** (Spez. §4):
  - Was nur einen selbst oder die App-Daten betrifft, passiert sofort. `melden(text, { rueckgaengig })` zeigt dann „Rückgängig“ mit Zeitbalken, ca. 8 Sekunden, pausiert bei Hover oder Fokus.
  - Rückfragen (`Bestaetigung.svelte`) gibt es nur, wenn andere betroffen sind (siehe §0).
  - Jede Zustandsänderung in `zustand.svelte.ts` hat eine Umkehr. Sofort-Aktionen geben `Umkehr | null` zurück.
- **Gemeinsamer Demo-Zustand** in `lib/demo/zustand.svelte.ts`:
  - Inhalt: Rolle, Kinder-Filter, Zusagen, Dienstplan, Tausch, Termine (und eigene), Fundbüro, Alben, Anwesenheit, Abzeichen, Infos und gelesene Infos.
  - Er bleibt beim Seitenwechsel erhalten, beim Neuladen wird er zurückgesetzt.
  - `demoZuruecksetzen()` für Unit-Tests.
- **Konten (Testversion):**
  - `lib/demo/konten.ts` (Rollen) und `lib/demo/familie.ts` (Kinder, Gruppen, `termineFuer`, `meineMinis`).
  - „Du siehst die App als“ steht am PC unten in der Seitenleiste und am Handy unter „Mehr“. Ein Wechsel führt zur Startseite des Kontos.
  - Ein Direktaufruf von `/leitung/*` setzt die Rolle auf Leitung.
  - In E2E-Tests über `lib/e2e-hilfen.ts` wechseln (`kontoWechseln`, `alsLeitung`, `ueberMehr`), nicht mit `goto` neu laden.
- **Namen:** `anzeigeNamen()` in `lib/namen.ts` (Vorname, bei Doppelten das Nachnamen-Initial, sonst Nummer).
- **Verständlichkeit:**
  - Marken an Terminen nennen Kind und Gruppe („Lena, Jonas · Gruppe Füchse“).
  - Filter haben eine sichtbare Überschrift.
  - Die Monatsansicht hat eine Farblegende.
- **Logo, Favicon und App-Icon** sind das Jungschar-Bildzeichen, ausgeschnitten aus dem Logo auf jungschar.at. ⚠️ Die Zustimmung der KJS ist offen (E8, #10).
- **Barrierefreiheit:**
  - „Zum Inhalt springen“, `aria-current` in der Navigation.
  - Umschalter und Filter sind echte Radio-Gruppen, Dialoge nutzen das native `<dialog>`.
  - `prefers-reduced-motion` wird beachtet, Touch-Ziele sind mindestens 44 px groß.
- **Backend** (`apps/api`): bisher nur `GET /api/status` und CORS. Noch keine Datenbank angelegt.

---

## 3. Technik

| Teil | Technik | Ort |
|---|---|---|
| Frontend | SvelteKit 3 + Svelte 5 (Runes), TypeScript 6, `adapter-static`, Basispfad `/jungschar-hub` | `apps/web` |
| Backend | Hono auf Cloudflare Workers (portabel gehalten) | `apps/api` |
| Hosting | GitHub Pages (Frontend), Cloudflare Workers / D1 / R2 mit **EU-Jurisdiktion** (Backend, noch nicht deployt) | Entscheidungen 0001, 0002 |
| Design | Theme „Wald“: Tokens in `apps/web/src/lib/design/tokens.css`, Schriften DM Serif Display und DM Sans über `@fontsource` (lokal) | Entscheidung 0003 |
| Tests | Vitest (Unit, Projekt `server`), Playwright mit den Projekten **handy** (Pixel 7) und **pc** (1440×900) | `*.spec.ts`, `*.e2e.ts` |
| CI | `ci.yml` (Typen, Lint, Unit, E2E, API), `datenschutz-guard.yml` (gitleaks, keine Datendateien) | `.github/workflows` |
| Deploy | `deploy-pages.yml`: auf `main` erst nach grüner CI | |

### Wichtige Dateien

```
apps/web/src/
  lib/design/tokens.css        Farben, Schriften, Radien (Rollen-Tokens!)
  lib/navigation.ts            feste Navigation (+ Tests)
  lib/kalender.ts              Monatsraster, Gruppierung (+ Tests)
  lib/demo/*.ts                Fantasiedaten: termine, aktionen, minis, spiele, fundbuero, gruppen,
                               konten (Rollen), familie (Kinder, Gruppen, Filter)
  lib/demo/zustand.svelte.ts   gemeinsamer Demo-Zustand mit Umkehrfunktionen
  lib/meldung.svelte.ts        Rückmeldungen (Toast) mit Rückgängig
  lib/aufgaben.ts              „Bitte erledigen“ und „Als Nächstes“ (+ Tests)
  lib/namen.ts                 anzeigeNamen() (+ Tests)
  lib/e2e-hilfen.ts            gemeinsame Schritte für Playwright
  lib/components/              Bausteine (Knopf, MehrMenue, KinderLeiste, KindMarke, Angemeldet,
                               SeitenKopf, Umschalter, InfoBox, Bestaetigung, …)
  lib/components/leitung/      Teile des Leitungsraums (Anwesenheit, Notfallkarte,
                               TerminePlanen, InfosSchicken, AbzeichenVergeben)
  routes/                      Seiten (siehe Tabelle oben)
apps/api/src/index.ts          Hono-Worker
docs/konzept/konzept-v2.md     Gesamtkonzept
docs/entscheidungen/           Entscheidungslog (0001 Hosting, 0002 Framework, 0003 Design)
```

### Befehle

```sh
npm install
npx vite dev --host 127.0.0.1 --port 5173   # in apps/web (siehe §4)
npm run check                            # Typen Web + API
npm test                                 # Unit-Tests Web + API
npm run lint -w @jungschar-hub/web       # Prettier + ESLint
npm run test:e2e -w @jungschar-hub/web   # Playwright Handy + PC (baut selbst)
```

**Teststand:** 108 Unit-Tests, 2 API-Tests, 144 E2E-Tests (plus 2 nur auf Handy bzw. PC), alle grün.

---

## 4. Arbeitsweise und Stolperfallen

**Arbeitsweise:**
- **Immer auf einem eigenen Branch arbeiten** (`feat/…`, `fix/…`, `docs/…`). `main` ist geschützt und nimmt nur PRs mit grünen Checks an. Vor jedem Commit `git branch --show-current` prüfen.
- **Nur explizite Pfade stagen**, nie ganze Ordner (`git add -- <dateien>`).
- **PR → Checks abwarten → Squash-Merge.** Branches werden danach automatisch gelöscht.

**Werkzeuge und Fallen:**
- **Git unter Windows:** Netzbefehle mit `git -c http.sslBackend=schannel push|pull|fetch`.
- **Basispfad in Git Bash:** Ein lokaler Build mit Basispfad braucht `MSYS_NO_PATHCONV=1 BASE_PATH=/jungschar-hub …`, sonst wird der Pfad umgewandelt.
- **Playwright lokal:** Er läuft mit `workers: 1`. Mehrere parallele Chromium-Instanzen ließen Seitenaufrufe hängen, wenn wenig Arbeitsspeicher frei war. In der CI läuft er parallel mit 2 Wiederholungen.
- **Vorschau-Server nach jedem Build neu starten:** `vite preview` kennt sonst die neuen Dateinamen nicht und liefert 404.
- **Brave-Screenshots** (claude-in-chrome) hängen gelegentlich direkt nach einem Fenster-Resize. Ein zweiter Versuch klappt meist. Die Handy-Breite (390 px) wird mit Playwright geprüft.
- **Dev-Server:**
  - `npm run dev:web -- --port …` reicht das Argument falsch weiter. Besser in `apps/web` `npx vite dev --host 127.0.0.1 --port 5173 --strictPort`.
  - Nach vielen Hot-Reloads lädt Vite Module doppelt (`?t=…`), die Anzeige wirkt dann inkonsistent, oder der Server hängt. Neu starten.
  - Unter Windows beendet das Stoppen der Shell den Vite-Prozess nicht. Den Node-Prozess gezielt beenden.
  - Für Sichtprüfungen ist `vite preview` am Build stabiler.
- **Svelte-Falle:** `obj[key] ??= []` auf `$state` gibt das rohe Array zurück, nicht den Proxy (`assignment_value_stale`). Deshalb erst zuweisen, dann lesen. Unit-Tests (Node, ohne Proxys) fangen das **nicht**, nur E2E.
- **Testdaten folgen dem echten Datum:** `demoStichtag()` reicht das echte Datum bis 12.12.2026 durch. E2E-Tests dürfen nicht an „vergangen“ oder „kommend“ einzelner Termine hängen. Am 16. und 17.10. kippten deshalb schon zwei Tests.
- **E2E:** Vor einem Klick nicht `count()` auf noch nicht gerenderte Listen verwenden, sondern auf `toHaveCount(n)` bzw. `toBeVisible()` warten.

**Abhängigkeiten:**
- **TypeScript 7** und **@types/node 26** sind zurückgestellt, Dependabot ignoriert diese Major-Updates. Grund: TS 7 bricht `eslint-plugin-svelte`, und die Laufzeit ist Node 24.

**Inhalte und Datenschutz:**
- **Svelte-Links** brauchen `resolve()` aus `$app/paths` (ESLint-Regel). Externe Links bekommen einen Kommentar `eslint-disable-next-line svelte/no-navigation-without-resolve`.
- **Keine echten Daten** im Repo, in Issues oder in Screenshots. Fremde Dokumente nur verlinken.

---

## 5. Nächste Schritte

### 1. Leitungsbereich: Verwaltungszentrum für Gruppenleiter*innen (#37), **fertig** (mit der UX-Überarbeitung zum Leitungsraum umgebaut, siehe §0; die Liste unten ist Geschichte)

**Erledigt:**
- PR #43: Punkt 1 (Rollenwechsel), Punkt 2 (Navigation), Punkt 3 (Übersicht), Punkt 6 (Dienstplan und Tausch)
- PR #46: Punkt 4 (Gruppen, Anwesenheit, Notfallkarte) und Punkt 8 (Abzeichen)
- PR #47: Punkt 5 (Termine planen) und Punkt 9 (Info an die Gruppe)
- Danach: Punkt 7 (Anmeldungen und Küchenübersicht). Damit ist #37 komplett.

**Mögliche Erweiterungen später:**
- Warteliste
- Anmeldung durch Familien (Phase 2)
- PDF-Export
- Mehrere eigene Gruppen pro Leiter*in im Test zeigen

**Bausteine für Formulare:**
- `Feld.svelte`: Beschriftung, Hilfe und Fehler mit `aria-describedby` und `aria-invalid`.
- `lib/eingaben.ts`: Prüfregeln. Dieselben Regeln prüft später auch das Backend.
- Neue Seiten jeweils in `leitungNavigation` eintragen. Sie dürfen erst dort stehen, wenn die Seite existiert, sonst bricht das Prerendering.

Ziel: Alles, was Leiter*innen organisieren, an einem Ort, professionell und übersichtlich. Der Umbau soll so laufen:

1. **Rollenwechsel für die Demo:** Schalter „Ansicht: Familie / Leitung“ in der Seitenleiste bzw. unter Mehr, gespeichert im Demo-Zustand.
2. **Navigation bleibt fest:**
   - PC: neue Seitenleisten-Gruppe „Leitung“ (Übersicht, Gruppen, Termine planen, Dienstplan, Anmeldungen, Abzeichen).
   - Handy: Einstieg über „Mehr → Leitungsbereich“ und auf der Startseite. Dort gibt es Unter-Tabs, keine neuen Menüpunkte pro Termin.
3. **`/leitung` Übersicht:** Kennzahlen (Termine der Woche, offene Mini-Dienste, Tauschanfragen, Anmeldungen) und eine Aufgabenliste („3 Tausche warten auf Bestätigung“, „Abzeichen nach Gruppenstunde vergeben“, „Fundstück übergeben“).
4. **`/leitung/gruppen`:**
   - Teilnehmerliste mit Vornamen.
   - Anwesenheit pro Gruppenstunde abhaken.
   - Notfallkarte (Notfallkontakt, Allergien) nur für die eigene Gruppe, erfundene Daten, mit Hinweis auf Phase 2.
5. **`/leitung/termine`:** Formular „Neuer Termin“ (Titel, Datum, Zeit, Gruppe, Ort, Hinweis, Prüfung der Eingaben). Speichern mit Bestätigung, Ergebnis in `demo.termine` → erscheint im Kalender.
6. **`/leitung/minis`:**
   - Dienstplan bearbeiten (Mini einem Dienst zuweisen).
   - **Tausch bestätigen** über `tauschBestaetigen()`, das in `zustand.svelte.ts` schon vorbereitet ist.
   - Freie Dienste hervorheben.
7. **`/leitung/aktionen`:**
   - Anmeldeliste je Aktion (erfundene Kinder).
   - Küchenübersicht zusammengefasst nach den 14 LMIV-Allergenen.
   - Export als PDF (deaktiviert, Phase 2).
8. **`/leitung/abzeichen`:** Abzeichen an mehrere Kinder einer Gruppe vergeben, mit Bestätigung.
9. **„Info an die Gruppe“:** Nachricht an alle Eltern einer Gruppe, sichtbar für mindestens zwei Leiter*innen, **keine 1:1-Nachrichten an Kinder** (Konzept Kap. 7.1).
10. **Tests:**
    - E2E für jeden Ablauf, inklusive „Abbrechen ändert nichts“.
    - Unit-Tests für die Zustandslogik (`tauschBestaetigen` usw.).

### 2. Backend, erste echte API ohne Personenbezug (#38), **nach „Gruppen und Kinder verwalten“ und der Design-Runde**

- D1-Datenbank **mit `--jurisdiction=eu`** anlegen. Das geht nur beim Anlegen, siehe Hinweis in `wrangler.toml`.
- Tabellen für Termine, Aktionen (ohne Anmeldungen) und Spiele. Die Fantasiedaten dienen als Seed.
- Lesen ohne Login. Schreiben erst mit Leitungs-Login (Passkeys laut Konzept Kap. 11.3).
- Frontend: Wechsel von `lib/demo` auf `fetch`, mit Lade- und Fehlerzuständen.

### 3. Weitere Bausteine

- Impressum, Datenschutzinformation, Nutzungsbedingungen (#39). Pflicht vor dem Go-live.
- PWA mit Offline-Modus und Installation (#40).
- Dunkles Theme und Theme-Auswahl (#41).
- Später, nach DSFA-Freigabe (Phase 2): Anmeldung mit Notfalldaten, Lager-Modus offline, Galerie mit echten Fotos.

### 4. Organisatorisch: Phase 0, vor dem Go-live (Issues #14–#20)

Gespräch mit der Pfarrleitung (#14), Datenschutzreferat der Diözese (#15), KJS Linz (#16), DSFA (#17), AVV (#18), Einwilligungstexte (#19), Leiter-Onboarding (#20).

### Offene Entscheidungen

| # | Frage | Issue |
|---|---|---|
| E2 | Pfarrleitung als Verantwortlicher | #4 |
| E3 | Nutzt die Pfarre die Mini-App der KJSÖ? | #5 |
| E4 | Rechtsgrundlage Gruppenzugehörigkeit | #6 |
| E6 | Pfarr-Admin und Datenschutzzuständige*r | #8 |
| E7 | Speicherfristen | #9 |
| E8 | Projektname und **Jungschar-Logo** | #10 |
| E9 | Interesse der KJS OÖ (DiLK) | #11 |
| E10 | Haftpflicht für den ehrenamtlichen Betrieb | #12 |
| E11 | Foto-Einwilligung 14–17 | #13 |
| – | Datenschutz-Einstellungen der Eltern ↔ Galerie-Stufen, **nur gemeinsam mit dem Projektinitiator** | #44 |

E1 (Hofkirchen an der Trattnach) und E5 (Hosting) sind entschieden.

---

## 6. Wünsche und Vorgaben des Projektinitiators (bisher)

- **Design:** Theme „Wald“ als Standard, Abenteuer-Pass aus R5, andere Richtungen später als Themes. Modern, klar und intuitiv für Kinder, Jugendliche und Erwachsene. Am PC und am Handy gleich gut, mit eigenem Layout je Gerät.
- **Farben:** zuerst Jungschar-Petrol, dann Pfarre und Diözese (Ocker, Gelb), die Gemeindewappenfarben nur für kleine Details.
- **Navigation:** übersichtlich, feste Bereiche, kein Menüpunkt pro Event. Keine überfüllten Leisten: Die Leitung bekommt einen Punkt „Leitungsraum“, darin keine zweite Leiste, sondern eine eigene, lebendige Seite (16. Oktober 2026).
- **Funktion zuerst, Design später gemeinsam:** Gestaltung und Struktur aller Seiten werden in einer eigenen Runde angesehen, wenn das meiste an Funktionalität steht (16. Oktober 2026).
- **Gruppen und Kinder verwalten:** Gruppen anlegen und verwalten, Liste der Kinder und Jugendlichen mit Infos für die Leitung (16. Oktober 2026, Datenschutz gemeinsam klären).
- **Funktionen selbst bauen**, aber immer mit Link zum offiziellen Jungschar-Angebot.
- **Notrufe:** Die App wählt nie selbst, auch nicht nach Rückfrage. Die Nummern stehen nur als Text da, damit Kinder nicht aus Versehen anrufen (Wunsch vom 14. Oktober 2026).
- **Rückfragen nur, wenn andere betroffen sind**, sonst sofort mit „Rückgängig“ (Spezifikation vom 14. Oktober 2026, löst die frühere Regel „immer Bestätigungsdialog“ ab).
- Die **Wahl- und Geschäftsordnung** der KJS Linz dient nur als Verweis und als Wissensquelle für die KI, das Konzept baut kein DiLK-Werkzeug.
- **Diözese erst vor der öffentlichen Nutzung kontaktieren.** Bis dahin wird mit Fantasiedaten gebaut.
- **Datenschutzreferent erst ganz am Ende, dann alles auf einmal.** Bis dahin nicht pro Änderung nachfragen. Offene Fragen kommen in [docs/datenschutz-pruefliste.md](datenschutz-pruefliste.md).
- **Immer höchste Sicherheitsstandards, Best Practices und moderne Technik.** Im Zweifel die sicherere Variante wählen.
- **Alles verständlich und intuitiv:** Es muss klar erkennbar sein, was z. B. ein Gruppenname ist.
- **Fundbüro und Galerie speichern dauerhaft.** Fundstücke bleiben bis zum Austragen. In der Galerie wählt die Leitung pro Album die Sichtbarkeit: Teilnehmende, Familien der Pfarre, alle Angemeldeten oder öffentlich.
- **Datenschutz-Einstellungen der Eltern** werden später gemeinsam überarbeitet (#44).
- **Bedienung einfacher (14. Oktober 2026):**
  - weniger Infos auf einmal, Infos dort, wo man sie braucht
  - klar strukturierte Navigation, Leisten bündig am Rand
  - alles rückgängig machbar bzw. entfernbar
  - Details siehe §0 und die Spezifikation.
- **Kontenmodell klar zeigen:** Eltern mit mehreren Kindern, Kinder in mehreren Gruppen, Jugendlichen-Konten ab 14, Leitungskonten. Bei gleichen Vornamen in Listen den Nachnamen-Initial dazu.
