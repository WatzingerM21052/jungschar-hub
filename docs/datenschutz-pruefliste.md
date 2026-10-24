# Prüfliste für den Datenschutzreferenten

**Vorgehen (Wunsch des Projektinitiators, 14. Oktober 2026):** Die App wird zuerst komplett fertig gebaut, nur mit Fantasiedaten. Erst danach, und bevor sie beworben und wirklich genutzt wird, bekommt der Datenschutzreferent der Diözese **alles auf einmal** zum Ansehen. Bis dahin werden hier alle Punkte gesammelt, zu denen sein Urteil gebraucht wird. So muss er nicht wegen jeder einzelnen Änderung drüberschauen.

Bei jeder neuen Funktion, die Fragen zu Datenschutz, Kinderschutz oder Recht aufwirft, wird hier ein Punkt ergänzt.

---

## Grundsätzliches

| # | Thema | Was die App macht | Frage an den Referenten | Konzept |
|---|---|---|---|---|
| G1 | Verantwortlicher | Pfarre als Verantwortliche, Betrieb ehrenamtlich | Wer ist Verantwortlicher, wer Ansprechperson? | E2, E6 |
| G2 | Rechtsgrundlage Gruppenzugehörigkeit | Vorname und Gruppe der Kinder | Art. 9 Abs. 2 lit. d oder Einwilligung? | V2, E4 |
| G3 | Hosting | GitHub Pages (nur Programmcode, keine Daten), Cloudflare mit EU-Jurisdiktion für Daten | Auftragsverarbeitung, Drittlandbezug ok? | Entscheidung 0001 |
| G4 | Speicherfristen allgemein | Siehe einzelne Punkte | Fristen bestätigen | E7 |

## Galerie

| # | Thema | Was die App macht | Frage an den Referenten |
|---|---|---|---|
| F1 | **Dauerhafte Speicherung** | Fotos bleiben dauerhaft im Album (vorher geplant: 12 Monate). Ein Widerruf blendet das Kind sofort aus. | Ist dauerhafte Speicherung mit Einwilligung zulässig? Braucht es eine Überprüfung in Abständen? |
| F2 | **Sichtbarkeitsstufen pro Album** | Die Leitung wählt: nur Teilnehmende, Familien der Pfarre, alle Angemeldeten, öffentlich | Welche Einwilligung braucht welche Stufe (gemeinsam mit #44)? |
| F3 | **Stufe „öffentlich“** | Ohne Login sichtbar. Kinder ohne passende Zustimmung werden ausgeblendet. | Zulässig? Zusätzliche Bedingungen (z. B. keine Namen, nur Gruppenbilder)? |
| F4 | Freigabe | Vier-Augen-Freigabe jedes Fotos, EXIF entfernt | Ausreichend? |

## Fundbüro

| # | Thema | Was die App macht | Frage an den Referenten |
|---|---|---|---|
| U1 | Dauerhafte Speicherung | Fundstücke bleiben, bis die Leitung sie als abgeholt austrägt (vorher geplant: 8 Wochen). Nur Gegenstände, keine Personen. | Unbedenklich, solange keine Personen oder Namen zu sehen sind? |

## Leitungsbereich

| # | Thema | Was die App macht | Frage an den Referenten |
|---|---|---|---|
| L1 | **Notfallkarten** | Notfallkontakt, Telefon, Allergien (14 LMIV-Allergene), Medikamente, Ernährung, Hinweise. Sichtbar für die Leitung je nach Berechtigung (V2: GL eigene Gruppe oder Einteilung, Verantwortliche/Admin alle). Die Gruppenliste zeigt nur den Text „Allergie hinterlegt“, die Kinderliste neben dem Stammblatt (nur PC) und der Kopf des Stammblatts nur die ⚠-Marke mit den Allergen-Kurznamen, beides ohne Protokoll (siehe V11). Die Notfallkarte selbst muss am Handy wie am PC eigens aufgeklappt werden; das wird einmal pro Seitenbesuch und Kind protokolliert (nicht jeder einzelne Blick), ebenso das Anzeigen der Abholung (am PC schon beim Laden der Seite, weil sie dort fest offen ist). | Reicht das Berechtigungskonzept? Wie lange wird das Zugriffsprotokoll aufbewahrt (Konzept V13: 12 Monate)? |
| L2 | Anwesenheit | Pro Gruppenstunde wird abgehakt, wer da war, jeder Haken speichert sofort. Grundlage für Abzeichen. Im Kind-Detail steht „War bei n von m Gruppenstunden“. | Zweck ausreichend? Speicherfrist (Vorschlag: 12 Monate, wie V2)? |
| L3 | Abzeichen | Abzeichen für Erlebnisse, kein Ranking und keine Leistung. Die Familie sieht sie im Abenteuer-Pass. | Unbedenklich? |
| L4 | Mini-Dienstplan und Tausch | Vornamen und Dienste. Ein Tausch gilt erst nach Bestätigung durch die Leitung. | Wie V10 |
| L6 | **Anmeldelisten und Küchenübersicht** | Die Leitung sieht die Anmeldeliste der Aktion (Vorname, Gruppe). Die Küche sieht Ernährung und Allergene zuerst nur als Zahlen. Namen erst auf Klick, der Zugriff wird protokolliert. Kopie pro Veranstaltung laut Konzept V5: 14 Tage nach Ende löschen. | Datenminimierung ausreichend? Darf die Küche (evtl. Nicht-Leiter*innen) die Namen sehen? |
| L7 | **Namen in Listen** | Listen zeigen Vornamen. Bei gleichem Vornamen in derselben Liste kommt der Nachnamen-Initial dazu („Anna B.“). Haben zwei auch dasselbe Initial, wird durchnummeriert („Anna B. (1)“), statt mehr vom Nachnamen zu zeigen. Den vollen Nachnamen sieht nur die Leitung der eigenen Gruppe im Kind-Detail. (umgesetzt) | Ausreichend datensparsam? |
| L9 | **Kind-Detail (Stammblatt)** | Je nach Berechtigung (V2) sichtbar: voller Name, Stammdaten, Erlaubnisse, Abholung (protokolliert, am PC schon beim Laden), Notfallkarte (aufklappen, protokolliert), Hinweis für die Leitung (höchstens 200 Zeichen, protokolliert bei Änderung), Abenteuer-Pass mit Abzeichen (entfernbar mit Rückfrage) und Anwesenheitsquote. Vorschläge der GL zu Allergien/Erlaubnissen gelten sofort, sind gelb gestrichelt markiert und werden protokolliert. Kinder ohne Berechtigung haben keine Detailseite. (umgesetzt) | Ist die Anwesenheitsquote je Kind nötig oder zu viel? |
| L10 | **Kinder und Jugendliche verwalten** (entworfen 17.10.2026, im Bau) | Gruppen und Stammblatt je Kind, Spezifikation `docs/superpowers/specs/2026-10-17-gruppen-und-kinder-verwalten-design.md`. Die einzelnen Fragen stehen unten im Abschnitt „Gruppen und Kinder verwalten“ (V1–V11). | siehe V1–V11 |
| L8 | **Konten** | Elternkonto mit mehreren Kindern (je Kind Farbe und Initial), Kinder in mehreren Gruppen, eigenes Konto ab 14 (Konzept Kap. 4), Leitungskonten nur für eigene Gruppen. Jugendliche sehen nur eigene Termine und Dienste. (umgesetzt) | Altersgrenze 14 und Übergabe bestätigen (E11, #13) |
| L5 | Rollen | In der Testversion ein Umschalter, im Echtbetrieb Rollen aus dem Login (Passkeys) | Rollen- und Rechtekonzept prüfen (Konzept Kap. 11) |

## Gruppen und Kinder verwalten

Entschieden mit dem Projektinitiator am 17. Oktober 2026 (Spezifikation siehe L10).

| # | Thema | Was die App macht | Frage an den Referenten |
|---|---|---|---|
| V1 | **Admin sieht Gesundheitsdaten** | Der Admin sieht alles, auch Notfallkarten. Jeder Blick wird protokolliert. Abweichung von Konzept v2, Kap. 4.2 („pfarr_admin ohne Lesezugriff auf Gesundheitsdaten“). | Zulässig, oder braucht es eine Trennung wie im Konzept? |
| V2 | **Wer sieht welches Kind** | Gruppenleitung: eigene Gruppe, andere Kinder nur während einer Einteilung (Lager, Aktion). Jungschar-Verantwortliche und Admin: alle. | Berechtigungskonzept ausreichend? |
| V3 | Einwilligung ab 14 in Gesundheitsdaten | Jugendliche von 14 bis 17 mit eigenem Konto pflegen Stammdaten, Abholung und Notfallkarte selbst. Die Einwilligungen (Datenschutz, Gesundheitsdaten, Fotos) und die Erlaubnisse geben weiterhin die Eltern. Ab 18 entscheidet das Mitglied allein. Stellen Jugendliche auf „nur Zustimmungen“, sehen die Eltern nur Erlaubnisse und Einwilligungen. (umgesetzt) | Reicht ab 14 die eigene Einwilligung (§ 4 Abs. 4 DSG)? |
| V4 | Fotos 14–17 | Zustimmung der oder des Jugendlichen **und** eines Elternteils (wie KJS Linz). Jede Seite kann getrennt widerrufen. (umgesetzt) | Beide nötig, oder reicht die eigene (Handbuch der Diözese, S. 20)? |
| V5 | **Widerruf während einer Aktion** | Ein Widerruf zu Gesundheitsdaten wird erst nach dem Ende bereits angemeldeter Aktionen wirksam, damit das Kind am Lager sicher versorgt ist. Die Eltern sehen beim Widerruf das Datum, die Leitung sieht „Widerruf läuft bis …“. Danach wird die Notfallkarte ausgeblendet, gelöscht wird sie erst durch den Admin. (umgesetzt) | Zulässig (Art. 9 Abs. 2 lit. c DSGVO, lebenswichtige Interessen)? |
| V6 | Widerruf von Fotos | Wirkt für die Zukunft. Alte Fotos werden nicht durchsucht, nur konkret benannte entfernt. Keine Gesichtserkennung. Der Hinweis steht beim Widerruf. (umgesetzt) | Ausreichend? |
| V7 | **Papierkorb** | Gelöschtes bleibt 30 Tage wiederherstellbar, auch bei Löschanträgen der Familie. Jede Löschung bestätigt Admin oder Verantwortliche. | 30 Tage vertretbar? |
| V8 | **Protokoll** | Wer, was, wann, bei wem (voller Name des Kindes, nie der Inhalt). 1 Jahr live, danach Archiv-Datei für den Admin, nach 3 weiteren Jahren gelöscht. Auch der Admin wird protokolliert. | Fristen und Namensnennung ok? |
| V9 | **Papier-Erklärungen** | Für Kinder ohne Konto der Erziehungsberechtigten (der Admin schaltet das ein) und für Jugendliche unter 18 mit eigenem Konto ohne Eltern-Konto. Hochladen dürfen die Gruppenleitung der Gruppe und die Verantwortlichen (Entscheidung 23. Oktober 2026), die Zustimmung gilt sofort. Wer hochgeladen hat, darf die eigene Datei 7 Tage lang ansehen, ersetzen oder löschen, die Verantwortlichen immer. Andere Gruppenleiter*innen sehen nur „✓ Papier, Datum“. Löschen nimmt die Zustimmung weg. Gelöscht wird die Datei mit dem Kind. Die Testversion speichert keine Datei, nur Name, Typ und Größe; im Backend verschlüsselt. Auch volljährige Mitglieder mit eigenem Konto können eine Papier-Erklärung abgeben (Entscheidung 24. Oktober 2026). Widerruft jemand in der App, bleibt beim Dokument „Widerrufen am … (vom Mitglied selbst / von den Eltern in der App / auf Papier)“ stehen. Nach einem Widerruf zählt nur eine Erklärung, die später unterschrieben wurde. (umgesetzt) | Aufbewahrung, Zugriff und die 7-Tage-Frist ok? |
| V10 | Keine erziehungsberechtigte Person erreichbar | Bis zur Klärung gilt bei Fotos „nein“; der Admin kann Vormund oder Pflegeeltern verbinden. | Wie ist dieser Sonderfall zu handhaben? |
| V11 | **Notfallkarte: Marke und Kurznamen ohne Protokoll** | Die Marke ⚠ Allergie und die Kurznamen der Allergene stehen in der zugeklappten Notfallkarte bzw. im Kopf, ohne Protokoll; protokolliert wird das Aufklappen der Notfallkarte und das Anzeigen der Abholung (am PC beim Laden der Seite). | Ausreichend datensparsam? |
| V12 | Eltern sehen den „Hinweis für die Leitung“ | Den kurzen Hinweis der Leitung (höchstens 200 Zeichen) sehen auch die Eltern und Jugendlichen. | So belassen? |
| V13 | **Codes und Einladungen** | Der Gruppen-Code und der persönliche Einladungs-Link gelten 14 Tage. Ein Einladungs-Link lässt sich nur einmal einlösen. Einlösen können nur Eltern-Konten. In der Testversion sind die Codes vorhersagbar. Im Echtbetrieb: zufällig erzeugt (CSPRNG), Begrenzung der Fehlversuche, Groß- und Kleinschreibung egal. | Reicht das als Schutz vor Missbrauch? |
| V14 | Anmeldung über den Gruppen-Code | Die Daten einer wartenden Anmeldung (Name, Geburtsdatum, Name der Eltern) sieht bis zur Bestätigung nur die Leitung der Gruppe, Notfalldaten noch niemand. Gesundheitsdaten erscheinen überall nur mit gültiger Einwilligung, auch in Küche und Listen. | Ausreichend? |
| V15 | **Papierkorb auch bei Löschanträgen der Familie** | Auch was auf Antrag der Familie gelöscht wird, liegt 30 Tage im Papierkorb. Wiederherstellen darf nur der Admin. Die App merkt sich dabei nicht, ob die Löschung auf Antrag der Familie geschah, und fragt beim Wiederherstellen nicht nach. (umgesetzt in der Testversion) | Ist der Papierkorb bei einem Antrag nach Art. 17 zulässig? Soll das Wiederherstellen in diesem Fall gesperrt sein oder einen Hinweis zeigen? |
| V16 | **Löschantrag ablehnen** | Ein Löschantrag der Familie lässt sich nur mit Begründung ablehnen (10–300 Zeichen). Die Familie sieht im Stammblatt „Eure Löschanfrage vom … wurde nicht umgesetzt“, die Begründung und den Hinweis auf Beschwerde bei der Datenschutzbehörde und den Rechtsweg (Art. 12 Abs. 4). Die Begründung kommt nicht ins Protokoll. Nach 14 Tagen gilt ein offener Antrag als überfällig, die Frist von 1 Monat wird angezeigt. (umgesetzt) | Wortlaut ausreichend? Wo wird die Begründung im Echtbetrieb aufbewahrt und wie lange? |
| V17 | **Massen-Löschung** | Eine Gruppe samt Kindern darf nur der Admin löschen. Er tippt dazu den Gruppennamen ab und meldet sich erneut an (in der Testversion simuliert, im Backend echte erneute Anmeldung). Kinder in einer weiteren Gruppe werden nur aus dieser Gruppe genommen. Alle anderen Verantwortlichen und Admins sehen einen Hinweis, bis sie ihn zur Kenntnis nehmen. Beim Wiederherstellen kommen Gruppe, gelöschte Kinder und die nur herausgenommenen Kinder zurück, nicht aber Gruppen-Code und wartende Anmeldungen. (umgesetzt) | Reichen erneute Anmeldung und Benachrichtigung als Schutz? |
| V18 | **Papierkorb endgültig leeren** | Nach 30 Tagen zeigt die App einen Eintrag nicht mehr. Im Backend wird der Papierkorb nächtlich endgültig geleert, samt Datei-Anhängen (Papier-Einwilligungen kommen mit Paket 5b). Kennungen gelöschter Gruppen werden nicht neu vergeben, solange noch etwas auf sie zeigt (Papierkorb, offene Wechsel). | Frist und Ablauf ok? |
| V19 | **Rollen als Positivliste** | Rechte gibt es nur für ausdrücklich genannte Rollen (Verantwortliche, Admin). Eine unbekannte oder künftige Rolle bekommt die geringsten Rechte und sieht nur die eigenen Gruppen. Wer keine Leitungsrolle mehr hat, kommt nicht mehr in den Leitungsraum. Im Backend genauso. (umgesetzt) | Ausreichend? |
| V20 | Gruppenleitung zugleich Elternteil | Noch nicht umgesetzt, eigener Punkt vor dem Backend (Entscheidung 23. Oktober 2026): ein Konto mit mehreren Rollen. Am eigenen Kind ändert die Person, was Eltern zusteht, nur über „Meine Kinder“, damit im Protokoll klar ist, in welcher Rolle etwas geschah. „Rolle nehmen“ lässt das Eltern-Konto und die Verbindung zum Kind bestehen. | Ist diese Trennung der Rollen ausreichend? |
| V21 | **Rechte einer Gruppenleitung einschränken** | Der Admin kann einer Gruppenleitung einzelne Aktionen wegnehmen (Aufnehmen, Stammblatt, Abzeichen, Anwesenheit, Wechsel, Herausnehmen, Gruppe bearbeiten, Termine und Infos). Ansehen bleibt erlaubt. Die Person erscheint als „GL (eingeschränkt)“, gesperrte Knöpfe sind ausgeblendet, und die App prüft die Sperre auch selbst. Wird die Person Verantwortliche*r, fällt die Einschränkung weg. (umgesetzt) | Ausreichend als milderes Mittel vor dem Entzug der Rolle? |
| V22 | **Einteilung auf Zeit** | Die Verantwortlichen teilen eine Gruppenleitung für eine Aktion ein, mit einem wählbaren Vorlauf von 0 bis 30 Tagen (Standard 7) zur Vorbereitung. In diesem Zeitraum sieht sie die Stammblätter der angemeldeten Kinder und arbeitet im Team mit (Entscheidung 24. Oktober 2026): Vorschläge zu Allergien und Erlaubnissen, Hinweis für die Leitung, Abzeichen vergeben, Anwesenheit bei der Aktion (nur für angemeldete Kinder, ab dem Starttag). Bei Kindern ohne Eltern-Konto nur Allergie-Vorschläge, keine Erlaubnisse, weil niemand den Vorschlag bestätigen kann. Gesperrt bleiben Abzeichen entfernen, Herausnehmen, Wechsel, Einladungen, „nicht mehr dabei“, das Stammblatt ohne Eltern-Konto pflegen und Papier-Erklärungen. Die Kinderliste wird beim Einteilen übernommen; wer sich später anmeldet, kommt mit „Neu einteilen“ dazu. Ein- und Austeilen wird als heikle Aktion protokolliert. (umgesetzt) | Vorlauf und Umfang der Mitarbeit vertretbar? |
| V23 | **Trennen ab 18** | Hat ein volljähriges Mitglied 3 Monate nach dem 18. Geburtstag noch kein eigenes Konto, sehen die Verantwortlichen einen Hinweis. Mit „Trennen“ entsteht ein Einladungs-Link für ein eigenes Konto. Erst beim Einlösen werden die Eltern-Konten getrennt, offene Eltern-Links verfallen, und die Leitung erzeugt für ein volljähriges Mitglied mit eigenem Konto keine Eltern-Links mehr; nur das Mitglied selbst kann seine Eltern freiwillig koppeln (V25). Die Eltern sehen ab dem 18. Geburtstag den Hinweis, sich wegen eines eigenen Kontos zu melden. (umgesetzt) | Reicht das, oder sollen die Eltern beim Trennen benachrichtigt werden? |
| V24 | **Hinweise statt automatischem Löschen** | „Seit 3 Monaten ohne Gruppe“ und „volljährig ohne eigenes Konto“ erscheinen nur als Hinweis bei den Verantwortlichen, mit „Einer Gruppe zuordnen“, „Trennen“ oder „Löschen“ (mit Rückfrage und Papierkorb). Es wird nichts automatisch gelöscht. (umgesetzt) | Fristen von 3 Monaten angemessen? |
| V25 | **Eltern informiert halten** | Ein volljähriges Mitglied mit eigenem Konto kann seine Eltern freiwillig über einen Link koppeln (Entscheidung 24. Oktober 2026). Es wählt, was sie sehen: Termine und Aktionen immer, Abenteuer-Pass und Notfallkarte nur nach Wahl, und ob sie eine Anmerkung (höchstens 200 Zeichen, sichtbar für das Mitglied und die Leitung) schreiben dürfen. Die Eltern sehen nur lesend, ohne Rechte am Stammblatt, an Einwilligungen oder Anmeldungen. Das Mitglied kann die Einstellungen jederzeit ändern oder die Kopplung lösen. Nur das Mitglied erzeugt den Link, nie die Leitung. Wird das Mitglied gelöscht und innerhalb von 30 Tagen wiederhergestellt, kommen Kopplung und Anmerkung mit zurück. (umgesetzt) | Ausreichend als freiwillige, widerrufliche Weitergabe an die Eltern? |

## Kommunikation

| # | Thema | Was die App macht | Frage an den Referenten |
|---|---|---|---|
| K1 | Info an die Gruppe | Nachrichten nur an alle Eltern einer Gruppe, keine 1:1-Nachrichten an Kinder. Alle Leiter*innen der Gruppe sehen jede Info. Hinweis im Formular: keine Gesundheitsdaten, keine Infos über einzelne Kinder. | Kinderschutz-konform (Konzept 7.1)? Speicherfrist für Infos (Vorschlag: Ende des Jungscharjahrs)? |
| K3 | Info zurückziehen | Gesendete Infos können zurückgezogen werden (mit Rückfrage) und verschwinden dann bei den Familien. In der Testversion wird die Info ganz entfernt. (umgesetzt) | Soll für die Leitung ein Protokoll bleiben, und wie lange? |
| K4 | Gelesen-Status | Die Familie sieht, welche Infos neu sind. Eine Info gilt als gelesen, sobald sie geöffnet wird. Die Leitung sieht **nicht**, wer gelesen hat. | So belassen (keine Lesebestätigung an die Leitung)? |
| K2 | Termine | Titel, Ort, Zeit, Hinweis. Keine Namen von Kindern. Abgesagte Termine bleiben sichtbar markiert. | Unbedenklich? Kalender-Abo-Links enthalten nur Titel, Zeit und Ort. |

---

*Ergänzen, sobald weitere Bereiche fertig sind (Backend, Login, PWA, Impressum, Datenschutzinformation).*
