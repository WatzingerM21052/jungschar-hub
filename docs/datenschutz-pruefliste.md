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
| L1 | **Notfallkarten** | Notfallkontakt, Telefon, Allergien (14 LMIV-Allergene), Hinweise. Nur für die Leitung der eigenen Gruppe sichtbar. Jede Karte muss eigens aufgeklappt werden. Jeder Blick wird protokolliert (wer, wann, welches Kind). | Reicht das Berechtigungskonzept? Wie lange wird das Zugriffsprotokoll aufbewahrt (Konzept V13: 12 Monate)? |
| L2 | Anwesenheit | Pro Gruppenstunde wird abgehakt, wer da war. Grundlage für Abzeichen. | Zweck ausreichend? Speicherfrist (Vorschlag: 12 Monate, wie V2)? |
| L3 | Abzeichen | Abzeichen für Erlebnisse, kein Ranking und keine Leistung. Die Familie sieht sie im Abenteuer-Pass. | Unbedenklich? |
| L4 | Mini-Dienstplan und Tausch | Vornamen und Dienste. Ein Tausch gilt erst nach Bestätigung durch die Leitung. | Wie V10 |
| L6 | **Anmeldelisten und Küchenübersicht** | Die Leitung sieht die Anmeldeliste der Aktion (Vorname, Gruppe). Die Küche sieht Ernährung und Allergene zuerst nur als Zahlen. Namen erst auf Klick, der Zugriff wird protokolliert. Kopie pro Veranstaltung laut Konzept V5: 14 Tage nach Ende löschen. | Datenminimierung ausreichend? Darf die Küche (evtl. Nicht-Leiter*innen) die Namen sehen? |
| L7 | **Namen in Listen** | Listen zeigen Vornamen. Bei gleichem Vornamen in derselben Liste kommt der Nachnamen-Initial dazu („Anna B.“). Den vollen Nachnamen sieht nur die Leitung der eigenen Gruppe im Kind-Detail. (geplant, UX-Überarbeitung) | Ausreichend datensparsam? |
| L8 | **Konten** | Elternkonto mit mehreren Kindern, eigenes Konto ab 14 (Konzept Kap. 4), Leitungskonten nur für eigene Gruppen | Altersgrenze 14 und Übergabe bestätigen (E11, #13) |
| L5 | Rollen | In der Testversion ein Umschalter, im Echtbetrieb Rollen aus dem Login (Passkeys) | Rollen- und Rechtekonzept prüfen (Konzept Kap. 11) |

## Kommunikation

| # | Thema | Was die App macht | Frage an den Referenten |
|---|---|---|---|
| K1 | Info an die Gruppe | Nachrichten nur an alle Eltern einer Gruppe, keine 1:1-Nachrichten an Kinder. Alle Leiter*innen der Gruppe sehen jede Info. Hinweis im Formular: keine Gesundheitsdaten, keine Infos über einzelne Kinder. | Kinderschutz-konform (Konzept 7.1)? Speicherfrist für Infos (Vorschlag: Ende des Jungscharjahrs)? |
| K3 | Info zurückziehen | Gesendete Infos können zurückgezogen werden und verschwinden dann bei den Familien (geplant). Ein Protokoll bleibt für die Leitung. | Wie lange bleibt das Protokoll? |
| K2 | Termine | Titel, Ort, Zeit, Hinweis. Keine Namen von Kindern. Abgesagte Termine bleiben sichtbar markiert. | Unbedenklich? Kalender-Abo-Links enthalten nur Titel, Zeit und Ort. |

---

*Ergänzen, sobald weitere Bereiche fertig sind (Backend, Login, PWA, Impressum, Datenschutzinformation).*
