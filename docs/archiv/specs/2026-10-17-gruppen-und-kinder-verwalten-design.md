# Gruppen und Kinder verwalten

**Datum:** 17. Oktober 2026 · **Status:** von der Projektleitung im Gespräch abgestimmt (Entwürfe in der Design-Vorschau, `stammblatt.html`). Diese Spezifikation fasst das Ergebnis zusammen.

## Ziel

Die Leitung soll Gruppen anlegen und verwalten können und zu jedem Kind ein übersichtliches **Stammblatt** haben: alles, was man für Gruppenstunde und Lager braucht, an einem Ort. Dabei gilt:

- **Nur wer es braucht, sieht es.**
- **Nichts verschwindet aus Versehen:** Gelöscht wird nur nach Bestätigung, und auch dann gibt es 30 Tage einen Papierkorb.
- **Die Jungschar organisiert sich selbst:** Die Gruppenleitungen tragen Verantwortung für ihre Gruppe, und nicht alles hängt an einer Person.
- **Nachvollziehbar:** Ein Protokoll zeigt, wer was wann gemacht hat.

Nicht Teil davon:
- Backend (#38). Gebaut wird wie bisher mit Fantasiedaten, Links und Codes werden simuliert, und es werden keine Mails verschickt.
- Galerie mit echten Fotos (Phase 2). Hier stehen nur die Regeln für Foto-Einwilligungen.
- Der Feinschliff des PC-Layouts kommt in der späteren Design-Runde.

---

## 1. Rollen und wer was sieht

| Rolle | Sieht | Darf |
|---|---|---|
| **Erziehungsberechtigte** (Eltern, Pflegeeltern, Vormund) | ihre eigenen Kinder: Stammblatt, Abenteuer-Pass, Kind-Protokoll (wenn freigegeben) | Notfallkarte, Erlaubnisse, Abholung eintragen; Vorschläge der GL annehmen oder ablehnen; Kind anmelden (Gruppen-Code); Löschung beantragen; jährlich „Daten noch aktuell?“ bestätigen; ein zweites Elternteil einladen |
| **Jugendliche 14–17** | das eigene Stammblatt | wie Eltern, für sich selbst (Abschnitt 4.3) |
| **Gruppenleitung (GL)** | alle Kinder der eigenen Gruppe(n); andere Kinder **nur, solange** man für einen gemeinsamen Termin eingeteilt ist (Lager, Aktion) | **alle Rechte für die eigene Gruppe:** Kinder anlegen, Einladungs-Link und Gruppen-Code erzeugen, Anmeldungen bestätigen, Vorschläge machen, Hinweis für die Leitung schreiben, Abzeichen vergeben, Wechsel vorschlagen und annehmen, Kind aus der Gruppe nehmen, „nicht mehr dabei“ melden, Gruppe bearbeiten |
| **Jungschar-Verantwortliche** | alles | fast alles wie der Admin: Gruppen anlegen, GL ernennen und entfernen, Löschanfragen einzeln bestätigen, leere Gruppen löschen, Protokoll einsehen, Kind-Protokoll freigeben, Stammblätter ohne Eltern-Konto pflegen; zu zweit eine Admin-Übergabe beantragen |
| **Admin** | alles | dazu: Verantwortliche ernennen und absetzen, Massen-Löschungen, Papierkorb wiederherstellen, Protokoll-Archiv, einzelne Rechte von GL wegnehmen, 90-Tage-Sperre aufheben, „Ohne Konto der Erziehungsberechtigten“ einschalten |
| **Ursprungs-Admin** | alles | dazu: andere Admins herabstufen, die Ursprungs-Rolle an die Nachfolge weitergeben |

- **Name:** Die Rolle heißt „Jungschar-Verantwortliche“, damit sie nicht mit den bestehenden `mini_verantwortlich` (Konzept 4.2) verwechselt wird. In der Oberfläche reicht „Verantwortliche“, wo der Zusammenhang klar ist.
- **Einzelne Rechte wegnehmen:** Nur der Admin kann einer GL einzelne Rechte entziehen, wenn es irgendwo hakt. Das ist die Ausnahme und liegt versteckt im Admin-Bereich. Die Person ist dann als „GL (eingeschränkt)“ markiert.
- **Admin sieht alles, auch Gesundheitsdaten.** Das Öffnen wird wie bei allen anderen protokolliert. Damit weicht der Hub vom Konzept v2, Kap. 4.2 ab („pfarr_admin ohne Lesezugriff auf Gesundheitsdaten“). Das Konzept wird angepasst, und der Punkt kommt auf die Prüfliste.
- **Rollen auf Zeit** (Veranstaltungsleitung, Küche, Konzept 4.2) bleiben, wie sie sind. „Für einen Termin eingeteilt“ meint genau diese.

### 1.1 GL ernennen

Nur Admin und Jungschar-Verantwortliche ernennen GL oder nehmen jemandem die Rolle. Eine GL kann keine weiteren GL in ihre Gruppe holen, denn wer GL wird, sieht sofort alle Daten der Kinder.

### 1.2 Admin-Übergabe (Ausfall des Admins)

1. Zwei Jungschar-Verantwortliche **beantragen** gemeinsam, dass eine bestimmte Person zusätzlich Admin wird.
2. Der Admin wird **am Tag 1, 7 und 13** benachrichtigt, per Mail und groß in der App. Mit einem Klick kann er widersprechen.
3. Alle Verantwortlichen sehen den offenen Antrag.
4. Es gibt nur **einen offenen Antrag** zur gleichen Zeit.
5. **Widerspricht der Admin**, ist der Antrag vom Tisch. Dieselben zwei Personen können dann **90 Tage** lang keinen neuen Antrag stellen. Der Admin kann die Sperre vorzeitig aufheben und den beiden im selben Schritt die Rolle nehmen.
6. **Ohne Widerspruch** wird die Person nach **14 Tagen** zusätzlich Admin.

Der **Ursprungs-Admin** wird dadurch nie abgesetzt. Er bleibt voller Admin und kann einen so ernannten Admin jederzeit wieder herabstufen. Hört er bei der Jungschar auf, gibt er die Ursprungs-Rolle selbst weiter.

> **Nachtrag 30.10.2026 (Paket 7b):** Beim Weitergeben tippt der Ursprungs-Admin seinen eigenen Namen und den der Zielperson ein, gibt sein Passwort ein (Paket 7c) und wählt dann, ob die Person **zusätzlich** Ursprungs-Admin wird oder ihn **ersetzt**. Es kann also mehrere Ursprungs-Admins geben. Keiner kann einem anderen die Rolle nehmen oder ihn herabstufen; jede*r gibt sie nur selbst ab, solange mindestens einer bleibt.
>
> **Nachtrag 30.10.2026 (Paket 7c):** Muss es schneller gehen als 14 Tage, kann ein **Ursprungs-Admin** einem offenen Antrag sofort zustimmen oder eine Verantwortliche direkt zum Admin machen, jeweils mit seinem Passwort. Normale Admins können nur widersprechen.

---

## 2. Gruppen

**Eine Gruppe hat:**
- einen Namen mit optionalem Symbol, z. B. 🦊 Füchse
- einen Altersbereich, z. B. 8–10 Jahre
- eine oder mehrere GL
- einen Gruppen-Code bzw. Link für Anmeldungen

Wann und wo sich eine Gruppe trifft, läuft weiter über die Termine. Diese sind nicht regelmäßig und der Ort kann wechseln, daher gibt es keine festen Zeiten in der Gruppe.

- **Anlegen:** Jungschar-Verantwortliche und Admin. **Bearbeiten** (Name, Symbol, Altersbereich): auch die GL der Gruppe.
- **Gruppen-Code bzw. Link:** Nur die GL der Gruppe erzeugen und versenden ihn. Er gilt **14 Tage**, ist jederzeit erneuerbar, und ein alter Code verfällt dann sofort.
- **Ein Kind in mehreren Gruppen** bleibt möglich (z. B. Füchse und Minis).
- **Leere Gruppen** werden nie automatisch gelöscht.

### 2.1 Kind wechselt die Gruppe

Die alte GL schlägt vor („Anna → Adler“), und die neue GL nimmt an oder lehnt ab. Erst nach dem Annehmen sieht die neue Gruppe das Kind. Ohne Antwort erinnert die App die neue GL nach 14 Tagen.

### 2.2 Kind aus der Gruppe nehmen

- **Ist das Kind noch in einer anderen Gruppe**, wird es nur aus dieser entfernt. Das geht ohne Anfrage.
- **Hat es danach keine Gruppe mehr**, landet es in **„Ohne Gruppe“**. Das sehen nur Verantwortliche und Admin, und es wird nichts gelöscht. Nach 3 Monaten erinnert die App: „3 Kinder seit 3 Monaten ohne Gruppe, löschen?“, aber nur als Frage.

### 2.3 Gruppe auflösen

- **Leere Gruppe:** Jungschar-Verantwortliche oder Admin löschen sie mit einer Rückfrage.
- **Gruppe mit Kindern:** Die GL oder Verantwortliche stellen eine Anfrage an den Admin. Die App fragt dabei einmal: „Was passiert mit den 12 Kindern?“
  - **in Gruppe X verschieben**: Dann gilt der normale Wechsel, die neue GL nimmt an.
  - **nur aus der Gruppe nehmen**: Dann gilt 2.2.
  - **als „nicht mehr dabei“ melden**: Dann gilt Abschnitt 5.

  Kinder, die zusätzlich in einer anderen Gruppe sind, bleiben dort. Der Admin bestätigt alles in einem Schritt.

### 2.4 Jahreswechsel (Erinnerung im September)

- Die GL sehen eine Liste. Für Kinder, die aus dem Altersbereich herauswachsen, gibt es einen Wechsel-Vorschlag, z. B. „Anna (11) → Adler?“, danach weiter wie in 2.1.
- Kinder, die nicht weitermachen, melden die GL als „nicht mehr dabei“.
- Die Eltern bekommen die Bitte „Daten noch aktuell?“ und bestätigen mit einem Tipp oder ändern etwas.

---

## 3. Stammblatt eines Kindes

### 3.1 Handy: Variante A (Aufklappen)

- **Kopf:** Name, Alter, Geburtstag, Gruppen.
- **Warn-Marken** darunter: ⚠ Allergie, ⏳ Vorschlag offen, 📷✕ keine Fotos, ✎ Widerruf läuft.
- **Abschnitte zum Aufklappen:**

| Abschnitt | Inhalt | Wer trägt ein |
|---|---|---|
| 🪪 **Stammdaten** | Vor- und Nachname, Rufname, Geburtsdatum, T-Shirt-Größe, Geschwister in der Jungschar | GL legt Name und Gruppe an, Eltern ergänzen |
| 🚸 **Erlaubnisse** | **✓/✕-Symbolraster** (aus Variante C): allein heimgehen, Privatauto, Kleingruppe ohne Leitung, Rad, Schwimmen, Zecken/Pflaster/Sonnencreme, Fotos | Eltern |
| 👨‍👧 **Abholung** | berechtigte Personen mit Telefonnummer | Eltern |
| 🩹 **Notfallkarte** | 2 Notfallkontakte, Allergien, Medikamente, Ernährung | Eltern |
| 💬 **Hinweis für die Leitung** | Freitext, höchstens 200 Zeichen, ohne Warnhinweis im Formular | GL; Eltern sehen ihn |
| ⭐ **Abenteuer-Pass** | **Ausweis-Karte** (aus Variante E). Jedes Abzeichen bleibt mit Name, Datum und Anlass erkennbar. | GL vergeben |

- **Keine Versicherungsdaten.** Für einen Arztbesuch am Lager reicht die e-card, die gehört auf die Packliste.
- **Feste Felder statt freier Notizen.** Außer dem kurzen Hinweis gibt es keinen Freitext über Kinder.

### 3.2 Vorschläge der GL

Die GL kann bei Erlaubnissen, Abholung und Notfallkarte einen **Vorschlag** machen, z. B. eine Allergie, die beim Lager aufgefallen ist.
- Der Vorschlag **gilt sofort**, damit niemand gefährdet ist.
- Er ist gelb gestrichelt markiert („Vorschlag von Katrin · gilt schon · wartet auf die Eltern“).
- Die Eltern bestätigen oder lehnen ab.

### 3.3 PC: Variante F

Links die Kinderliste der eigenen Gruppe(n) mit Suche und Warn-Marken, rechts das Stammblatt aus 3.1 mit Sprungmarken statt Aufklappen. Den Feinschliff macht die Design-Runde.

### 3.4 Bestehende Seite

`/leitung/gruppe/[kind]` wird zu diesem Stammblatt ausgebaut. Anwesenheitsquote, Abzeichen-Vergabe und Notfallkarte gehen darin auf. Den Hinweis „wird protokolliert“ am Notfallkarten-Knopf gibt es nicht mehr. Dass protokolliert wird, steht einmal in der Datenschutzinfo.

---

## 4. Anmeldung, Konten und Einwilligung

### 4.1 Zwei Wege in die App

**Weg 1, die GL legt an:**
1. Die GL trägt Vorname, Nachname und Gruppe ein.
2. Die App erzeugt einen **persönlichen Einladungs-Link** für dieses Kind. Er gilt 14 Tage, wird nur einmal verwendet und lässt sich erneuern.
3. Die Eltern öffnen ihn, melden sich an oder registrieren sich, und das Kind hängt an ihrem Konto. Den Rest füllen sie selbst aus.

**Weg 2, die Eltern melden an:**
1. Die Eltern öffnen den Gruppen-Code bzw. Link und tragen ihr Kind ein.
2. Das Kind steht als **„Anmeldung wartet“** bei den GL. Bis zur Bestätigung sieht niemand außer den Eltern die Daten.
3. Eine GL bestätigt oder lehnt ab.

### 4.2 Mehrere Erziehungsberechtigte

- Ein Kind kann an **mehreren Konten** hängen. Mit „Zweites Elternteil einladen“ holt man das zweite dazu.
- Beide haben die gleichen Rechte. Ändert einer etwas, bekommt der andere einen Hinweis („Mama hat die Abholung geändert“).
- Ein Elternkonto kann mehrere Kinder haben, wie heute schon.

### 4.3 Jugendliche

- **Unter 14** verwalten nur die Erziehungsberechtigten.
- **Ab dem 14. Geburtstag** bekommen die Eltern das Angebot „Eigenes Konto für Anna anlegen?“. Sie entscheiden, wann, und können es aufschieben. Danach registriert sich die oder der Jugendliche über einen Einladungs-Link bzw. QR-Code, und alle Daten werden übernommen. Jugendliche ab 14 können sich auch selbst über einen Gruppen-Code anmelden. Dann laden sie einen Elternteil ein. Bis ein Elternteil verbunden ist, gelten Zustimmungen, die die Eltern brauchen (Lager-Anmeldung, Fotos), als „nein“ oder werden per Papier-Einwilligung (4.4) erfüllt.
- **14–17:** Die Eltern **bleiben immer verbunden**. Die oder der Jugendliche wählt, wie viel sie sehen:
  - **„Alles“:** Stammblatt, Notfallkarte, Termine, Pass.
  - **„Nur Zustimmungen“:** Die Eltern sehen nur Anfragen, die eine Zustimmung brauchen (Lager-Anmeldung, Fotos, andere Abfragen), und antworten mit „Ok“ oder „Nein“. Stammblatt und Notfallkarte pflegt die oder der Jugendliche selbst.
- **Fotos 14–17:** Es braucht die Zustimmung der oder des Jugendlichen **und** eines Elternteils, wie bei der KJS Linz. Fehlt eine davon, gilt „nein“.
- **18 ohne eigenes Konto:** Die Eltern bekommen den Hinweis „Anna ist jetzt volljährig, bitte ein eigenes Konto anlegen“. Gibt es nach 3 Monaten noch keines, sehen Admin und Verantwortliche „volljährig ohne eigenes Konto“ und haben zwei Möglichkeiten:
  - **Löschen** (Abschnitt 5), oder
  - **Trennen:** ein Einladungs-Link für ein eigenes Konto mit allen Daten, losgelöst von den Eltern.

### 4.4 Ohne Konto der Erziehungsberechtigten

Für Kinder, deren Erziehungsberechtigte kein Konto haben (kein Smartphone, keine Deutschkenntnisse, kein Kontakt mehr, verstorben):
- Der Admin schaltet beim Kind **„Ohne Konto der Erziehungsberechtigten“** ein.
- Dann pflegen die **GL der Gruppe** das Stammblatt, z. B. vom Papier-Anmeldeblatt, und Verantwortliche springen ein, wenn nötig.
- Jede Zustimmung lässt sich erfüllen, indem eine **unterschriebene Erklärung** (PDF oder Foto) hochgeladen wird. Im Stammblatt steht dann z. B. „Fotos: ✓ (Papier, 12.09.2026)“.
- Die Erklärungen sehen nur Admin und Verantwortliche, die GL sehen nur das ✓. Gelöscht werden sie zusammen mit dem Kind.
- Sobald ein Elternteil dazukommt oder die oder der Jugendliche ein eigenes Konto führt, übernehmen diese.
- Den Erziehungsberechtigten (Pflegeeltern, Vormund) kann der Admin auch einladen und mit dem Kind verbinden.

### 4.5 Einwilligung

- Beim ersten Ausfüllen bestätigen die Eltern **einmal** die Datenschutzinfo und die Einwilligung zu **Gesundheitsdaten** (Notfallkarte) und **Fotos**, jeweils mit Datum.
- Ohne Einwilligung zu Gesundheitsdaten bleibt die Notfallkarte leer und ist als „nicht ausgefüllt“ markiert. Das Kind darf trotzdem in der Gruppe sein.
- Gesundheitsdaten und Fotos sind **getrennt widerrufbar**, ohne dass das ganze Kind gelöscht wird.
- **Widerruf zu Gesundheitsdaten** wird erst **nach dem Ende aller Aktionen** wirksam, für die das Kind schon angemeldet ist. Die Eltern sehen beim Widerrufen: „Die Notfallkarte bleibt bis Ende des Lagers (So, 20.7.) für die Lagerleitung sichtbar, damit Anna sicher versorgt ist.“ Die GL sehen „✎ Widerruf läuft bis 20.7.“. Danach gilt Abschnitt 5.
- **Widerruf zu Fotos** gilt **für die Zukunft**: keine neuen Fotos, keine neuen Veröffentlichungen, 📷✕ in der Gruppenliste. Alte Fotos werden **nicht aktiv durchsucht**. Nennt jemand ein **konkretes Foto**, wird es entfernt. Gedrucktes bleibt. Eine Gesichtserkennung gibt es ausdrücklich nicht. Beim Widerruf steht das ehrlich dabei.

---

## 5. Löschen und Sperren

**Grundregel:** Nichts wird automatisch gelöscht. Jede Löschung bestätigt der Admin oder eine verantwortliche Person, und danach liegt sie noch 30 Tage im Papierkorb.

| Auslöser | Was sofort passiert | Danach |
|---|---|---|
| GL meldet „nicht mehr dabei“ | Das Kind ist für die GL **gesperrt** | Löschanfrage an Admin/Verantwortliche |
| Eltern bzw. Jugendliche beantragen die Löschung | nichts | Löschanfrage; nach 2 Wochen erinnert die App (DSGVO-Frist: 1 Monat) |
| Admin oder Verantwortliche löschen direkt | eine Rückfrage | gelöscht → Papierkorb |
| Kind ohne Gruppe (3 Monate), volljährig ohne Konto, Protokoll-Archiv nach 3 Jahren | nichts | nur ein Hinweis an Admin/Verantwortliche |

- **Papierkorb:** Gelöschtes kann der Admin **30 Tage** lang mit einem Klick wiederherstellen, egal wer gelöscht hat. Danach ist es endgültig weg. Das gilt auch für Massen-Löschungen.
- **Massen-Löschungen** (ganze Gruppe samt Kindern, alles) darf nur der Admin. Er muss den Gruppennamen abtippen und sein Passwort eingeben (Paket 7c). Alle Verantwortlichen werden benachrichtigt.
- **Vor dem Löschen** bekommen die Eltern das Angebot, den Abenteuer-Pass herunterzuladen.
- **Kein Widerspruch zu „nichts automatisch“:** Der Papierkorb wird nach 30 Tagen nur geleert, weil die Löschung vorher schon bestätigt wurde.

---

## 6. Protokoll

### 6.1 Admin-Protokoll (Admin und Verantwortliche)

- **Inhalt:** wer, was, wann und bei wem, mit vollem Namen und Gruppe (z. B. „Katrin hat die Notfallkarte von Anna Kartoffel (Füchse) geöffnet“). **Nie den Inhalt**, also keine Allergie und keine Nummer.
- **Alles wird protokolliert, auch der Admin.**
- **Gebündelt:** Routine wird zusammengefasst und lässt sich aufklappen, z. B. „Katrin hat am Lager 14× Notfallkarten geöffnet“ oder „Admin hat 23 Einträge bearbeitet“. Notfallkarte öffnen ist Routine.
- **Eigene Zeile für heikle Aktionen:** Löschen, Wiederherstellen, Rollen ändern, Kind-Protokoll freigeben oder schicken, Admin-Übergabe, Massen-Aktionen.
- **Filter:** Person, Kind, Gruppe, Zeitraum, „nur heikle“.
- **Unveränderlich:** Niemand kann Einträge löschen oder ändern.
- **Fristen:** 1 Jahr live, danach als **Archiv-Datei** für den Admin. Das Archiv wird nach 3 weiteren Jahren gelöscht, nach Bestätigung.
- **Gestaltung:** übersichtlich und schön lesbar, als Zeitleiste und nicht als rohe Tabelle.

### 6.2 Kind-Protokoll

Alles zu einem Kind, gefiltert aus dem Admin-Protokoll. Admin und Verantwortliche können es den Eltern **im Konto freigeben** oder **als PDF schicken**. So lässt sich auch eine Auskunftsanfrage nach DSGVO beantworten.

---

## 7. Bildschirme

| Wer | Bildschirm |
|---|---|
| GL | **Gruppe** `/leitung/gruppe`: Kinderliste mit Warn-Marken, Kind anlegen, Einladungs-Link bzw. Gruppen-Code, „Anmeldung wartet“, Wechsel-Anfragen, Jahreswechsel |
| GL | **Stammblatt** `/leitung/gruppe/[kind]`: Variante A, am PC Variante F |
| Eltern / Jugendliche | **Mein Kind**: Stammblatt ausfüllen, Vorschläge bestätigen, Einwilligungen und Widerruf, Sichtbarkeit (14+), zweites Elternteil einladen, Löschung beantragen |
| Verantwortliche / Admin | **Verwaltung**: Gruppen, GL ernennen, Anfragen (Löschen, Auflösen, Übergabe), Ohne Gruppe, Papierkorb, Protokoll, Kind-Protokoll |
| Admin | zusätzlich: Verantwortliche ernennen, Rechte einschränken, Archiv, Massen-Aktionen |

- **Navigation schlank:** kein neuer Menüpunkt. Die Verwaltung ist eine Karte im Leitungsraum, nur für Verantwortliche und Admin sichtbar.
- **Testversion:** Fantasiedaten. Der Rollen-Umschalter bekommt Admin und Jungschar-Verantwortliche dazu.

---

## 8. Offene Fragen für den Datenschutzreferenten

Werden in `docs/datenschutz-pruefliste.md` ergänzt (L10 und neue Punkte):

1. Admin sieht auch Gesundheitsdaten (Abweichung von Konzept 4.2).
2. Sichtbarkeit nur eigene Gruppe plus Einteilung auf Zeit; Verantwortliche sehen alles.
3. Ab 14 eigene Einwilligung in Gesundheitsdaten ausreichend?
4. Fotos 14–17: beide Zustimmungen (KJS Linz) oder nur die eigene (Diözese-Handbuch)?
5. Widerruf von Gesundheitsdaten erst nach Ende angemeldeter Aktionen (Art. 9 Abs. 2 lit. c DSGVO)?
6. Fotos: Widerruf nur für die Zukunft, Entfernen nur konkret benannter Fotos.
7. Papierkorb 30 Tage auch bei Löschanträgen der Familie.
8. Protokoll mit vollem Namen, 1 Jahr live, Archiv 3 weitere Jahre.
9. Papier-Einwilligungen als Upload: Aufbewahrung und Zugriff.
10. Sonderfall: keine erziehungsberechtigte Person erreichbar.

---

## 9. Umsetzung in Paketen (Vorschlag für den Plan)

1. **Datenmodell und Rollen** in den Fantasiedaten: Gruppen, Kinder, Erziehungsberechtigte, Rollen Admin/Verantwortliche/GL, Protokoll-Einträge; Rollen-Umschalter erweitern.
2. **Stammblatt** (A + Raster + Ausweis, PC: F) und Vorschläge der GL.
3. **Gruppe verwalten:** Kinderliste, anlegen, Einladung, Gruppen-Code, Anmeldung wartet, Wechsel, aus Gruppe nehmen, Jahreswechsel.
4. **Eltern-Seite „Mein Kind“:** ausfüllen, Einwilligung, Widerruf, zweites Elternteil, Jugendliche 14+.
5. **Verwaltung:** Gruppen, GL ernennen, Anfragen, Ohne Gruppe, Papierkorb, Papier-Einwilligung.
6. **Protokoll:** Admin-Protokoll mit Bündelung und Filtern, Kind-Protokoll.
7. **Admin-Übergabe und Ursprungs-Admin.**
8. **Doku:** Konzept 4.2 anpassen, Prüfliste, STAND.md.
