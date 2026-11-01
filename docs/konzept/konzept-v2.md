# Jungschar- & Ministranten-Hub Hofkirchen/Tr. – Konzept v2

| | |
|---|---|
| **Version** | 2.2 – Überarbeitung des Entwurfs „Concept Document“ (v1, PDF), inkl. Feedback-Runde 1 |
| **Stand** | 30.10.2026 |
| **Status** | Entwurf zur Abstimmung mit Pfarre, KJS OÖ und diözesanem Datenschutzreferat |
| **Grundlage** | Entwurf v1, Vorgaben und Vorlagen der Kath. Jungschar Österreichs (KJSÖ) und der Kath. Jungschar der Diözese Linz (KJS OÖ), Datenschutz-Handbuch der Diözese Linz, Kirchliche Datenschutzverordnung, DSGVO/DSG, AI Act |

| Version | Datum | Änderung |
|---|---|---|
| 2.0 | 13.10.2026 | Erste Fassung von v2 |
| 2.1 | 13.10.2026 | Feedback-Runde 1: sofort mit Fantasiedaten bauen, Freigabe vor der öffentlichen Nutzung; Funktionen selbst bauen und immer zusätzlich offiziell verlinken; Notfallkontakt und Allergien dauerhaft für die eigene Gruppenleitung; Glossar-Erklärer mit KI; Wahl- und Geschäftsordnung nur als Verweis und KI-Wissensquelle |
| 2.2 | 30.10.2026 | Anmeldung: E-Mail + Passwort Pflicht, Passkey empfohlen, 2FA für die Leitung, Google/GitHub nur nachträglich verknüpfbar; externe Dienste erlaubt, aber mit möglichst wenig Daten (Entscheidung 0004, Kap. 6.9, 11.2, 11.3) |

> **Wichtiger Hinweis:** Dieses Konzept wurde sorgfältig recherchiert, ist aber **keine Rechtsberatung**. Gebaut wird ab sofort mit Fantasiedaten. **Vor der öffentlichen Nutzung mit echten Daten** muss das Konzept vom **diözesanen Datenschutzreferenten der Diözese Linz** (datenschutz@dioezese-linz.at) geprüft und freigegeben werden. Das ist laut Handbuch der Diözese ohnehin Pflicht (siehe Kap. 5.2). Alle Stellen, die eine juristische Klärung brauchen, sind mit ⚖️ markiert.

---

## Inhalt

1. Management Summary
2. Prüfung des Entwurfs v1: Was bleibt, was korrigiert werden muss
3. Was es schon gibt: selbst bauen, offiziell verlinken
4. Zielgruppen, Rollen und Altersstufen
5. Rechtlicher Rahmen
6. Datenschutzkonzept
7. Kinderschutz by Design
8. Module im Detail (überarbeitet)
9. KI-Konzept („Jungschar-Buddy“)
10. Rollen- und Rechtematrix (korrigiert)
11. Technische Architektur und Sicherheit
12. Governance, Betrieb und Verantwortung
13. Roadmap (neu)
14. Offene Entscheidungen
15. Go-Live-Checkliste
16. Quellen

---

## 1. Management Summary

**Die Idee trägt.** Eine mobile Plattform, die Eltern, Kinder, Minis und Gruppenleiter*innen der Pfarre verbindet, löst echte Probleme: Zettelwirtschaft bei Anmeldungen, verstreute WhatsApp-Gruppen, Allergie-Listen auf Papier beim Lager, Mini-Pläne als PDF.

**Damit daraus ein tragfähiges Projekt wird, ändert v2 fünf Dinge grundlegend:**

1. **Jetzt bauen, vor dem Echtbetrieb freigeben lassen.** Entwickelt und getestet wird ab sofort **ausschließlich mit Fantasiedaten**. Bevor der Hub öffentlich genutzt wird und echte Daten von Kindern speichert, holen wir die Zustimmung der Pfarre und des **diözesanen Datenschutzreferenten** ein. In der Diözese Linz darf eine neue Datenanwendung nicht ohne diese Zustimmung in Betrieb gehen. Dazu gehören Datenschutz-Folgenabschätzung, Auftragsverarbeitungsvertrag und Einwilligungstexte (Phase 0 als **Tor vor dem Go-live**).
2. **Selbst bauen, offiziell verlinken.** Für vieles gibt es schon offizielle Angebote der Jungschar: die **Mini-App einteilung.minis.at**, die **Jungschar-Spieledatenbank** (spiele.wien.jungschar.at), das **Lagerkochbuch** (lagerkochbuch.at) und das Gruppenleiter-Magazin **voll.bunt**. Der Hub baut die **Funktionen selbst** (Dienstplan mit Tausch, Spielesammlung, Küchen-Rechner …), damit alles an einem Ort ist. Fremde Inhalte werden **nicht kopiert**. Bei jeder Funktion steht zusätzlich ein Hinweis **„Offizielles Angebot der Jungschar“** mit Link, für alle, die lieber das nutzen.
3. **Altersgrenze 14 statt ~12.** Österreich hat das Einwilligungsalter auf 14 Jahre festgelegt (§ 4 Abs. 4 DSG). Die Diözese Linz argumentiert zusätzlich mit der Religionsmündigkeit ab 14. Unter 14 läuft alles über die Eltern.
4. **Notfalldaten dort, wo sie gebraucht werden.** Notfallkontakt und Allergien bleiben **dauerhaft im Familienprofil** gespeichert, solange die Eltern das wollen. Die **Leitung der eigenen Gruppe** sieht sie immer, auch in normalen Gruppenstunden (wie heute beim Papier-Infoblatt). Zeitlich begrenzt sind nur der Zugriff von Lager- und Küchenteam und die Offline-Kopie auf dem Lager-Handy.
5. **KI mit Leitplanken.** Für Kinder gibt es keinen freien KI-Chat. Der „Liturgie-Erklärer“ beruht auf einem **geprüften Glossar**. Eine KI formuliert die Antworten kindgerecht um, antwortet aber **nur aus dem Glossar**. Für Leiter*innen gibt es zusätzlich den Kreativ-Assistenten. Für alle KI-Funktionen gilt: Kennzeichnung nach Art. 50 AI Act (gilt seit 2.8.2026), **keine personenbezogenen Daten in Prompts**, EU-Verarbeitung.

**Empfohlener Start (MVP):** Termine und Kalender, Infos und Elternbriefe, Fundbüro (nur Gegenstände), Leiter-Toolbox mit eigener Spielesammlung und Links zu den KJS-Angeboten sowie eine Hilfe- und Kinderschutz-Seite. Anmeldung, Notfall- und Allergiedaten werden parallel mit Fantasiedaten gebaut und gehen erst nach der Freigabe live.

---

## 2. Prüfung des Entwurfs v1

### 2.1 Was gut ist und bleibt

- **Vier Säulen** (Eltern, Kinder/Minis, Leiter*innen, Assistenz): sinnvolle Gliederung.
- **PWA, Offline-First für das Lager:** richtig, weil Lagerhäuser oft schlechten Empfang haben.
- **Unterprofile für Kinder statt eigener Konten:** richtig, im Detail angepasst (Kap. 4).
- **Rollenbasierte Rechte (RBAC):** richtig, wird zu einem feineren Modell ausgebaut (Kap. 10).
- **„Bestehende Strukturen nicht neu erfinden“ (v1, Kap. 7):** richtig, wird in v2 konsequent umgesetzt (Kap. 3).

### 2.2 Korrekturen gegenüber v1

| # | Aussage in v1 | Problem | Korrektur in v2 |
|---|---|---|---|
| K1 | Eigene Konten für Jugendliche „ab ~12 Jahren“ | Das Einwilligungsalter liegt in Österreich bei **14** (§ 4 Abs. 4 DSG, Art. 8 DSGVO). Die Diözese Linz empfiehlt unter 14 immer die Einwilligung der Erziehungsberechtigten. | Eigenes Konto ab **14**. Für 12- und 13-Jährige höchstens ein elternverwaltetes Unterprofil mit eigenem Gerätezugang (Kap. 4.3). |
| K2 | Datenschutzkapitel deckt nur die Rollen ab | Es fehlen Verantwortlicher, Rechtsgrundlagen, Löschfristen, DSFA, Auftragsverarbeitung, Datenpannen-Prozess und die **diözesane Freigabepflicht**. | Vollständiges Datenschutzkonzept (Kap. 6) und Governance (Kap. 12). |
| K3 | Notfalldaten „nur aggregiert“ sichtbar | Im Notfall braucht die Leitung die Daten des einzelnen Kindes. Rein aggregierte Daten wären ein Sicherheitsrisiko für die Kinder. | Gestaffelt: Die Leitung der eigenen Gruppe sieht Notfallkontakt und Allergien ihrer Kinder dauerhaft, die Lagerleitung (18+) alle Teilnehmenden für die Dauer der Veranstaltung, die Küche Aggregate (Kap. 8.3). |
| K4 | Mitgliedschaft bei Minis und Jungschar wird nicht als sensibel behandelt | Zugehörigkeit zu einer kirchlichen Gruppe lässt auf die **religiöse Überzeugung** schließen und ist damit ein sensibles Datum nach Art. 9 DSGVO. Die KJSÖ-Mini-App behandelt das genauso. | Alle Personen- und Teilnahmedaten gelten als Art.-9-Daten. Eine Veröffentlichung außerhalb der Gruppe (Pfarrblatt, Website) braucht eine eigene Einwilligung. |
| K5 | Eigener Ministranten-Dienstplan mit Tauschbörse | Die KJSÖ betreibt mit einteilung.minis.at bereits ein offizielles Werkzeug dafür, allerdings ohne Tauschbörse. | Eigener Dienstplan mit Tausch im Hub. Daneben ein Link „Offizielles Angebot: Mini-App der KJSÖ“ (Kap. 3, 8.4). |
| K6 | „Indizierung der offiziellen KJS OÖ Spiele-Datenbank“ | Die Spieledatenbank wird von der **KJS Wien** betrieben (spiele.wien.jungschar.at). Fremde Inhalte zu indizieren oder für eine KI zu nutzen, berührt **Urheberrecht und Datenbankschutz** (§§ 76c ff. UrhG). | Eigene Spielesammlung mit selbst geschriebenen Beschreibungen, dazu der Link zur offiziellen Datenbank. Fremde Inhalte nur mit schriftlicher Erlaubnis übernehmen oder für die KI nutzen (Kap. 8.9, 9). |
| K7 | KI-Spielgeschichten für Jugendliche „eingeschränkt“, Service-Bot für Kinder | Ein freier KI-Chat mit Kindern birgt ein hohes Risiko (Fehlinformation, ungeeignete Inhalte, Altersgrenzen der KI-Anbieter, Transparenzpflichten). | Kein freier Chat für Kinder. Ein **Glossar-Erklärer**, der nur aus geprüften Inhalten antwortet, für alle Altersgruppen. Kreativ-Assistent nur für Leiter*innen (Kap. 8.10, 9). |
| K8 | Mini-Pass „belohnt regelmäßige Dienste“ | Laut KJS Linz erfolgt die Einteilung immer in Absprache. Manche Kinder (z. B. mit getrennt lebenden Eltern) können nicht jede Woche. Ein Belohnungssystem nach Häufigkeit erzeugt Druck und benachteiligt sie. | Abzeichen für **Erlebnisse und Meilensteine** (Aufnahme, erstes Lager, Sternsingen), nicht für Häufigkeit. Keine Ranglisten (Kap. 8.5). |
| K9 | „Social-Media-Posts“ per KI | Posts mit Kinderfotos sind ein eigenes Rechtsthema (Recht am eigenen Bild, Einwilligung, Kinderschutzrichtlinie). | KI liefert nur Textentwürfe ohne Namen. Fotos werden nie an die KI übergeben. Die Freigabe erfolgt durch einen Menschen. |
| K10 | Roadmap: Notfall-Erfassung in Monat 1–2 | Echte Gesundheitsdaten vor DSFA und Freigabe zu erheben wäre unzulässig. | Gebaut wird mit Fantasiedaten. Echte Daten erst nach der Freigabe (Phase 0 als Tor vor dem Go-live, Kap. 13). |
| K11 | Funktionsmatrix: „Leiter: Vollzugriff“ | Jugendliche Gruppenleiter*innen (ab 15/16) wären selbst minderjährig und hätten Zugriff auf die Gesundheitsdaten **aller** Kinder. | Gruppenleiter*innen sehen nur die Daten **ihrer eigenen Gruppe**. Lager- und Küchenleitung mit Einzeldaten ab 18 (Kap. 4, 10). |
| K12 | Nicht berücksichtigt: laufende Pfarrstrukturreform | In der Diözese Linz werden Pfarrgemeinden zu neuen Pfarren zusammengelegt. Damit kann sich der **datenschutzrechtlich Verantwortliche** während des Projekts ändern. | Übergaberegelung im Vertrag und mandantenfähige Architektur (Kap. 12.4). |

---

## 3. Was es schon gibt: selbst bauen, offiziell verlinken

| Angebot | Betreiber | Was es kann | Im Hub: selbst gebaut + Link |
|---|---|---|---|
| **Mini-App** – einteilung.minis.at | KJSÖ (gemeinsam verantwortlich mit der Pfarre, Art. 26 DSGVO), Server in Deutschland | Messen freigeben, Minis tragen sich selbst ein, Mail-Erinnerungen, Gruppeneinteilung, Kontakt unter Minis (abschaltbar) | **Eigener Dienstplan mit Tauschbörse** (Kap. 8.4). Link „Offizielles Angebot: Mini-App der KJSÖ“. |
| **Jungschar-Spieledatenbank** – spiele.wien.jungschar.at | KJS Wien (über jungschar.at verlinkt) | Spiele für Jungschar- und Minigruppen | **Eigene Spielesammlung** mit selbst geschriebenen Beschreibungen, Filtern und Favoriten (Kap. 8.9). Link zur offiziellen Datenbank. |
| **voll.bunt** – vollbunt.jungschar.at | KJSÖ | Gruppenleiter-Magazin, Artikel und Modelle | Lesezeichen im Programmbaukasten, Link zum Magazin |
| **Lagerkochbuch** – lagerkochbuch.at | Jungschar | Rezepte, Speisepläne, Verwaltung | **Eigener Küchen-Rechner** mit eigener Rezeptsammlung, Mengen und Allergenen (Kap. 8.3). Link zum Lagerkochbuch. |
| **Lagerquartier** – lagerquartier.at, **Jungscharhäuser OÖ** | Jungschar / KJS Linz | Lagerhäuser finden | Link (eine eigene Häuserdatenbank lohnt sich nicht) |
| **Vorlagen der KJS Linz** | KJS Linz (Material → Dokumentvorlagen) | Einverständniserklärung, Elternbrief mit Anmeldeformular, Infoblatt mit den Daten des Kindes, Qualifikationsbestätigung | **Inhaltliche Vorlage** für die digitalen Formulare: gleiche Felder, gleiche Sprache, Wiedererkennung für Eltern |
| **Gruppenleiter-Meldung** | KJS Linz (Daten & Anmeldung) | An- und Abmeldung von Gruppenleiter*innen beim Diözesanbüro, das auch aus Kinderschutzgründen wichtig ist | Im Leiter-Onboarding als Schritt verlinken. **Keine automatische Datenübermittlung** an die KJS. |
| **Kinderschutz** – KJSÖ-Kinderschutzrichtlinie, Kinderschutzbeauftragte KJS Linz, „Im Anlassfall – was tun?“ | KJSÖ / KJS Linz | Richtlinie, Verpflichtungserklärung, Plakat, Anlassfall-Leitfaden | Hilfe-Seite in der App, Pflichtschritt im Leiter-Onboarding (Kap. 7) |
| **„Jungschararbeit online“** (Social-Media-Leitfaden 2023) | KJSÖ | Regeln für Fotos, Messenger, Altersgrenzen | Grundlage der Kommunikationsregeln im Hub |
| **Elternbriefe, Erstkommunion-Formular mit Datenschutz** | Diözese Linz | Gestaffelte Foto-Einwilligungen, Verweis auf die Datenschutzinformation „Pastoral“ | Vorbild für gestaffelte Foto-Einwilligungen (Kap. 6.4) |

**Grundsatz:** Der Hub baut die Funktionen selbst, damit Eltern, Kinder und Leiter*innen alles an einem Ort haben. Fremde **Inhalte** (Rezepte, Spielbeschreibungen, Behelfe) werden nicht kopiert, denn Funktionen sind frei, Texte und Datenbanken aber urheberrechtlich geschützt. Übernahme nur mit schriftlicher Erlaubnis.

**„Offizielles Angebot“-Hinweis:** Jede Funktion, für die es ein offizielles Jungschar-Angebot gibt, zeigt dezent einen Link dorthin (z. B. „Lieber die offizielle Mini-App der KJSÖ nutzen? → einteilung.minis.at“). So bleibt der Hub ein Partner der Jungschar statt eine Konkurrenz.

---

## 4. Zielgruppen, Rollen und Altersstufen

### 4.1 Zielgruppen

| Zielgruppe | Hauptbedarf | Erfolgskriterium |
|---|---|---|
| **Eltern / Erziehungsberechtigte** | Termine, schnelle Anmeldung, wissen was mitzunehmen ist, Kontakt im Notfall | Anmeldung in unter 3 Minuten, kein Papierformular mehr |
| **Kinder unter 14** (Jungschar ca. 7–13, Minis ab der Erstkommunion) | Spaß, eigene Erfolge sehen, Rallye | Freude ohne Druck, keine Datenspuren |
| **Jugendliche ab 14** (ältere Minis, angehende Leiter*innen) | Eigene Termine, Dienste, Tausch | Selbstständig, ohne Elternumweg |
| **Gruppenleiter*innen** (ab 15/16) | Gruppenstunden planen, Material, Infos an die Gruppe | Weniger Organisation, mehr Zeit mit Kindern |
| **Lager- und Teamleitung** (18+) | Anmeldungen, Notfalldaten, Küche, Dokumentation | Alles offline am Lager, rechtssicher dokumentiert |
| **Mini-Verantwortliche** | Einteilung, Vertretungen | Weniger Lücken im Dienstplan |
| **Pfarre** (Leitung, Pfarrbüro, Datenschutzzuständige) | Überblick, Rechtssicherheit | Prüfbare Dokumentation, keine Datenpannen |

### 4.2 Rollenmodell

| Rolle | Wer | Alter | Kernrechte |
|---|---|---|---|
| `kind` | Unterprofil im Elternkonto | < 14 | Eigener Abenteuer-Pass, eigene Termine. Nutzung nur auf einem vom Elternteil freigeschalteten Gerät. |
| `jugendlich` | Eigenes Konto | 14–17 | Eigene Termine, eigene Mini-Dienste, Tauschanfragen. Foto-Einwilligungen gemeinsam mit einem Elternteil (Kap. 4.3). |
| `elternteil` | Eigenes Konto | 18+ | Anmeldungen, Notfalldaten und Einwilligungen für eigene Kinder, Unterprofile verwalten |
| `gruppenleitung` | Eigenes Konto + Freischaltung | ab 16 (ab 15 mit Begleitung, laut KJS Linz) | **Nur die eigene Gruppe:** Teilnehmerliste mit Vornamen, Anwesenheit, Infos an die Gruppe, **Notfallkontakt** und **Allergien/Medikamente** der Kinder dieser Gruppe (dauerhaft, für die Gruppenstunden). Keine Daten anderer Gruppen. |
| `veranstaltungsleitung` | Pro Veranstaltung zugewiesen | **18+** | Für die eigene Veranstaltung und deren Dauer: Einzelnotfalldaten, Anmeldeliste, Lager-Protokoll |
| `kueche` | Pro Veranstaltung zugewiesen | 16+ | Allergene und Ernährungsformen, **nur aggregiert**. |
| `kuechenleitung` | Pro Veranstaltung zugewiesen | **18+** | Wie `kueche`, zusätzlich bei **schweren** Allergien Vorname und Gruppe, damit gezielt ausgegeben werden kann (Kap. 8.3). |
| `mini_verantwortlich` | Freischaltung | 16+ (Empfehlung) | Mini-Einteilung, Tausch bestätigen |
| `pfarr_admin` | Benannt von der Pfarre | 18+ | Rollen vergeben, Leiter-Freischaltung, Löschaufträge. **Kein** Lesezugriff auf Gesundheitsdaten. |
| `datenschutz` | Datenschutzzuständige*r der Pfarre | 18+ | Protokolle einsehen, Auskunfts- und Löschanfragen abwickeln |
| `technik` | Betreiber / Entwickler | 18+ | Systembetrieb. **Kein** routinemäßiger Zugriff auf Inhaltsdaten, Notfallzugriff nur protokolliert (Kap. 11). |

**Grundsätze:**

- Rollen sind **zeitlich und räumlich begrenzt**: Die Rechte `veranstaltungsleitung` und `kueche` gelten nur für eine Veranstaltung und enden automatisch einige Tage nach deren Ende.
- **Vier-Augen-Prinzip bei der Leiter-Freischaltung:** Die Freischaltung erfordert die Bestätigung durch `pfarr_admin` und dass die Onboarding-Schritte erfüllt sind (Kap. 7.3).
- **Gesundheitsdaten nur für die eigene Gruppe.** Gruppenleiter*innen, auch minderjährige, sehen nur die Notfall- und Allergiedaten der Kinder, die sie selbst betreuen. Das entspricht der heutigen Praxis mit dem Papier-Infoblatt der KJS Linz. Daten aller Teilnehmenden einer Veranstaltung sehen nur volljährige Rollen. Diese Abwägung wird in der DSFA begründet. ⚖️

### 4.3 Altersstufen im Detail

| Alter | Konto | Einwilligungen | Begründung |
|---|---|---|---|
| **unter 12** | Unterprofil, kein eigenes Login. Nutzung auf dem Gerät der Eltern oder einem von ihnen gekoppelten Gerät, entsperrt per PIN. | Alle durch die Eltern | Art. 8 DSGVO, § 4 Abs. 4 DSG |
| **12–13** | Wie oben. Optional ein **gekoppeltes eigenes Gerät** (Freischaltung durch die Eltern per QR-Code, entsperrt per PIN), weiterhin im Elternkonto. | Alle durch die Eltern | Wie oben. Ein eigenes Gerät ohne eigenes Konto ist der Kompromiss für ältere Minis. |
| **14–17** | Eigenes Konto (E-Mail + Passwort, Passkey empfohlen, Kap. 11.3). Eltern bleiben für Veranstaltungsanmeldungen verknüpft. | **Foto-Einwilligungen (F1–F6): jugendliche Person UND ein Elternteil.** Fehlt eine der beiden Zustimmungen, gilt „nein“. Konto-Nutzung und Push: die jugendliche Person selbst. **Veranstaltungsanmeldung** (Vertrag, Aufsicht): **Eltern**. | Die KJS Linz („Rechtliches & Versicherungen“) verlangt für die Veröffentlichung von Fotos die Zustimmung der abgebildeten Person **und** bei unter 18-Jährigen die eines Elternteils. Auch ihre Vorlagen haben zwei Unterschriftsfelder (Kind und Eltern). Das Handbuch der Diözese (S. 20) hält für 14- bis 17-Jährige die eigene Einwilligung für ausreichend (Religionsmündigkeit). v2 wählt die strengere Variante, bis der Datenschutzreferent entscheidet (E11). Zur Anmeldung sagt das Handbuch: „Die Anmeldung zu einem Sommercamp etwa ist keine datenschutzrechtliche Fragestellung“. Dafür braucht es die Unterschrift der Erziehungsberechtigten. |
| **ab 18** | Eigenes Konto | Selbst | – |

**Wechsel der Altersstufe:** Zum 14. Geburtstag lädt die App die Eltern ein, ein eigenes Konto für das Kind anzulegen („Übergabe“). Die bisherigen Daten werden übernommen. Die jugendliche Person bestätigt die bestehenden Foto-Einwilligungen zusätzlich selbst, die Zustimmung der Eltern bleibt bestehen. Bis zu dieser Bestätigung gilt für Veröffentlichungen „nein“. Eine Aufstufung zur Leitungsrolle passiert **nie automatisch**, sondern nur nach dem Onboarding (Kap. 7.3).

> **Warum keine PIN-Anmeldung über das Internet?** Eine 4-stellige PIN als Login lässt sich leicht durchprobieren. In v2 entsperrt die PIN nur lokal ein **bereits gekoppeltes Gerät**. Die eigentliche Berechtigung kommt über einen gerätegebundenen Schlüssel, den ein Elternteil freigegeben hat.

---

## 5. Rechtlicher Rahmen

### 5.1 Übersicht

| Bereich | Rechtsquelle | Bedeutung für den Hub |
|---|---|---|
| Datenschutz allgemein | **DSGVO**, österr. **DSG** | Grundsätze, Rechtsgrundlagen, Betroffenenrechte, TOMs, DSFA |
| Kirchlicher Datenschutz | **Kirchliche Datenschutzverordnung** der Österr. Bischofskonferenz (Decretum Generale, in Kraft seit 25.5.2018, umgesetzt nach Art. 91 DSGVO) | Eigene kirchliche Strukturen: **Kirchliche Datenschutzkommission**, Datenschutzbeauftragte*r der Kath. Kirche in Österreich, **Bereichs-Datenschutzreferent*in** je Diözese, Datenschutzzuständige*r je Einrichtung |
| Diözesane Umsetzung | **Handbuch Datenschutz und Datensicherheit in der Diözese Linz** (2023) | Freigabepflicht für neue Datenanwendungen, Verzeichnis bei der Diözese, Muster-AVV, Formular für Datenpannen (Portal „DiALog“) |
| Einwilligung Minderjähriger | Art. 8 DSGVO, **§ 4 Abs. 4 DSG** (14 Jahre) | Altersstufen (Kap. 4.3) |
| Sensible Daten | **Art. 9 DSGVO** | Religionszugehörigkeit (Teilnahme), Gesundheit (Allergien, Medikamente) |
| Datenschutz-Folgenabschätzung | Art. 35 DSGVO, **DSFA-V** der Datenschutzbehörde | Umfangreiche Verarbeitung sensibler Daten schutzbedürftiger Personen (Minderjähriger). Eine DSFA ist **zu erwarten**. Die endgültige Einschätzung trifft die Diözese. ⚖️ |
| Bildnisschutz | **§ 78 UrhG** (Recht am eigenen Bild), Urheberrecht der Fotografierenden | Galerie, Fundbüro, Pfarrblatt |
| Urheberrecht / Datenbanken | UrhG, **§§ 76c ff. UrhG** (Datenbankschutz) | Keine Übernahme fremder Behelfe, Spiele oder Rezepte ohne Erlaubnis |
| Aufsichtspflicht / Haftung | **§ 160 ABGB** (Pflege inkl. unmittelbarer Aufsicht; jungschar.at zitiert noch die alte Fassung § 146), Schadenersatzrecht | Dokumentation am Lager (Medikamente, Elternkontakt), Altersgrenzen der Leitungsrollen |
| Jugendschutz | **Oö. Jugendschutzgesetz** (es gilt das Gesetz des Aufenthaltsbundeslands) | Infos und Regeln bei Lagern außerhalb von OÖ |
| Kinderschutz | **Rahmenordnung** der Bischofskonferenz „Die Wahrheit wird euch frei machen“ (2021), **Kinderschutzrichtlinie der KJSÖ** | Verpflichtungserklärung, Schulung, erweiterte Strafregisterbescheinigung, Ansprechpersonen sichtbar machen |
| KI | **AI Act** (VO (EU) 2024/1689): Art. 4 (KI-Kompetenz; seit dem Digital Omnibus, VO (EU) 2026/1744, eine Pflicht, **Maßnahmen zur Förderung** der KI-Kompetenz zu setzen), **Art. 50** (Transparenz, **seit 2.8.2026 anwendbar**, nicht vom Digital Omnibus verschoben) | Kennzeichnung von KI-Interaktion und KI-Texten, Einschulung der Leiter*innen |
| Endgeräte-Speicher / Cookies | **§ 165 TKG 2021** | Nur technisch notwendiger Speicher, dann ist kein Cookie-Banner nötig |
| Impressum / Offenlegung | **§ 5 ECG**, **§ 25 MedienG** | Impressum und Offenlegung in der App |
| Lebensmittel | **LMIV (VO (EU) 1169/2011), Anhang II** – 14 Hauptallergene | Allergen-Erfassung in einheitlichen Kategorien |
| Barrierefreiheit | WCAG 2.1 AA (Empfehlung) | Für eine Pfarr-App vermutlich keine gesetzliche Pflicht. Empfohlen, weil Eltern und Kinder mit Beeinträchtigungen sonst ausgeschlossen werden. ⚖️ |

### 5.2 Die zentrale Vorgabe der Diözese Linz

Aus dem Handbuch Datenschutz der Diözese Linz (S. 12 und 33):

- Eine neue Datenanwendung **darf ohne Zustimmung des zuständigen Bereichs-Datenschutzreferenten nicht in Betrieb genommen werden**. Die Pfarre muss die geplanten Verarbeitungstätigkeiten melden. Die Diözese prüft sie und dokumentiert sie im **Verzeichnis der Verarbeitungstätigkeiten**.
- Das Verzeichnis führt **die Diözese, nicht die Pfarre**.
- Mit Dienstleistern ist ein **Auftragsverarbeitungsvertrag nach Art. 28 DSGVO** abzuschließen. Ein Muster gibt es im Mitarbeiter*innen-Portal „DiALog“ oder beim Datenschutzreferenten.
- **Datenpannen:** sofort an die Datenschutzzuständigen der Pfarre, dann das Formular „Meldung einer Datenschutz-Verletzung“ an den diözesanen Datenschutzreferenten. Die Meldung an die Behörde binnen 72 Stunden erfolgt über die/den Datenschutzbeauftragte*n der Kath. Kirche in Österreich.
- **Veröffentlichungen** (Pfarrblatt, Website): immer vorher Zustimmung, mit konkreter Nennung des Mediums.

**Kontakt:** Datenschutzreferent der Diözese Linz, Hafnerstraße 18, 4021 Linz, datenschutz@dioezese-linz.at (laut Handbuch, Stand 2023 – vor Kontaktaufnahme Aktualität prüfen).

---

## 6. Datenschutzkonzept

### 6.1 Verantwortlichkeiten

| Rolle nach DSGVO | Wer | Anmerkung |
|---|---|---|
| **Verantwortlicher** (Art. 4 Z 7) | Die **Pfarre** als kirchliche Rechtsperson, vertreten durch Pfarrer bzw. Pfarrleitung. Nicht die „Jungschar Hofkirchen“, die keine eigene Rechtsperson ist. | ⚖️ Nach der Pfarrstrukturreform ist das die **neue Pfarre**, in der Hofkirchen Pfarrteilgemeinde wird. Übergabe vertraglich regeln (Kap. 12.4). |
| **Auftragsverarbeiter** (Art. 28) | Betreiber und Entwickler des Hubs; Hosting-Anbieter, E-Mail-Dienst und ggf. KI-Anbieter als **Sub-Auftragsverarbeiter** | Ein AVV ist Pflicht. Betreibt eine Privatperson den Hub, ist sie Auftragsverarbeiter und trägt eigene Pflichten (Art. 28, 32, 82 DSGVO). Deshalb Kap. 12.3 beachten. |
| **Gemeinsam Verantwortliche** (Art. 26) | Nur falls die KJS OÖ den Hub später für mehrere Pfarren anbietet | Vorbild ist das Modell der Mini-App (KJSÖ + Pfarre). Für das MVP mit einer Pfarre ist das **nicht** nötig. |
| **Datenschutzzuständige*r der Einrichtung** | Von der Pfarre benannt | Laut Kirchlicher Datenschutzverordnung für die operativen Aufgaben vor Ort |

### 6.2 Verarbeitungstätigkeiten

| # | Zweck | Daten | Betroffene | Rechtsgrundlage (Vorschlag ⚖️) | Sichtbar für | Löschung |
|---|---|---|---|---|---|---|
| V1 | **Konto und Login** | Name, E-Mail, Passwort-Hash, ggf. Passkey, 2FA-Geheimnis, Kennung verknüpfter Konten, Rolle | Eltern, Jugendliche, Leiter*innen | Art. 6 Abs. 1 lit. b (Nutzungsvertrag) | Person selbst, Admin (ohne Passwort) | Bei Kontolöschung. Inaktive Konten nach 24 Monaten Erinnerung, nach 27 Monaten Löschung. |
| V2 | **Gruppenzugehörigkeit** (Jungschar, Minis) | Vorname, Nachname, Geburtsjahr, Gruppe | Kinder, Jugendliche | Art. 6 Abs. 1 lit. b bzw. f **iVm Art. 9 Abs. 2 lit. d** (Mitglieder einer religiösen Organisation, keine Weitergabe nach außen). **Oder** ausdrückliche Einwilligung nach Art. 9 Abs. 2 lit. a, wie es die Mini-App macht. Die Diözese entscheidet. | Leitung der eigenen Gruppe, Eltern (eigenes Kind) | 12 Monate nach Austritt bzw. letzter Teilnahme |
| V3 | **Termine und Infos** | Termindaten, Gruppe | – (keine Personendaten im Termin) | – | Gruppe | Termine 24 Monate nach dem Datum archivieren oder löschen |
| V4 | **Veranstaltungsanmeldung** | Kind, Veranstaltung, Erziehungsberechtigte, Notfallkontakt, Abholregelung, Mitfahrgelegenheit | Kinder, Eltern | Art. 6 Abs. 1 lit. b (Teilnahmevertrag, Aufsicht) iVm Art. 9 Abs. 2 lit. d bzw. a | Veranstaltungsleitung | **3 Monate nach Ende** der Veranstaltung. Eine Rumpfliste für Haftungsfragen (wer war dabei) bleibt ⚖️ bis zu 3 Jahre (Verjährung nach § 1489 ABGB). |
| V5 | **Gesundheits- und Notfalldaten** | Notfallkontakt, Allergien (LMIV-Kategorien), Unverträglichkeiten, Ernährungsform, Medikamente, Hinweise (Schwimmen, Zeckenimpfung, darf allein heimgehen) | Kinder | Notfallkontakt: Art. 6 Abs. 1 lit. b/f. Gesundheitsangaben: **ausdrückliche Einwilligung, Art. 9 Abs. 2 lit. a**. Im akuten Notfall zusätzlich Art. 9 Abs. 2 lit. c (lebenswichtige Interessen). | Gestaffelt (Kap. 8.3) | **Familienprofil:** dauerhaft, solange das Kind dabei ist und die Eltern zustimmen. Einmal im Jahr (Start des Jungscharjahrs) bitten wir die Eltern, die Angaben zu prüfen. Löschung 12 Monate nach Austritt. **Kopie pro Veranstaltung:** 14 Tage nach Ende gelöscht. |
| V6 | **Lager-Protokoll** (Aufsichtspflicht-Doku) | Medikamentengabe, Elternkontakt, Arztbesuch, Vorfälle | Kinder, Leiter*innen | Art. 6 Abs. 1 lit. c/f (Nachweis der Aufsicht), Art. 9 Abs. 2 lit. f (Rechtsansprüche) ⚖️ | Veranstaltungsleitung, Pfarr-Datenschutz | ⚖️ Frist mit Diözese klären (Vorschlag: 3 Jahre, verschlüsselt, Zugriff nur mit Begründung) |
| V7 | **Foto-Galerie** | Fotos, Veranstaltung | Abgebildete Personen | Ausdrückliche Einwilligung (Art. 6 Abs. 1 lit. a, Art. 9 Abs. 2 lit. a bei religiösem Kontext, § 78 UrhG) | Pro Album von der Leitung gewählt: Teilnehmende, Familien der Pfarre, alle Angemeldeten oder öffentlich (Kap. 8.8) | **Dauerhaft** (Wunsch der Pfarre, Entscheidung 2026-10-14), solange die Einwilligung besteht. Widerruf blendet das Kind sofort aus. ⚖️ Mit dem Datenschutzreferat abstimmen. |
| V8 | **Veröffentlichung** (Pfarrblatt, Website, Social Media) | Fotos, Namen | Abgebildete | Eigene, **pro Medium** erteilte Einwilligung | Öffentlich | Außerhalb des Hubs. Der Hub speichert nur die Einwilligung und deren Widerruf. |
| V9 | **Fundbüro** | Fotos von Gegenständen | – (sofern ohne Personen und Namen) | – | Eltern der Veranstaltung | Bis die Leitung das Fundstück als abgeholt austrägt (Entscheidung 2026-10-14) |
| V10 | **Mini-Dienste und Tausch** | Vorname, Dienst, Tauschanfrage | Minis | Wie V2 | Minis und Mini-Verantwortliche der Pfarre | Dienste 12 Monate nach Termin |
| V11 | **Abenteuer-Pass** | Abzeichen, Datum | Kinder | Wie V2 | Kind, Eltern, vergebende Leitung | Bei Austritt (Export als PDF für die Familie möglich) |
| V12 | **Einwilligungsnachweise** | Wer, wann, welcher Text in welcher Version, Widerruf | Alle | Art. 7 Abs. 1 (Nachweispflicht), Art. 6 Abs. 1 lit. c | Pfarr-Datenschutz | 3 Jahre nach Widerruf bzw. Ende der Verarbeitung ⚖️ |
| V13 | **Sicherheits-Protokolle** | Zugriffe auf Gesundheitsdaten, Admin-Aktionen, Logins | Nutzende | Art. 6 Abs. 1 lit. f, Art. 32 | Pfarr-Datenschutz, Technik | 12 Monate |
| V14 | **Leiter-Onboarding** | Datum der unterschriebenen Verpflichtungserklärung, der Schulung und der **vorgelegten** Strafregisterbescheinigung | Leiter*innen | Art. 6 Abs. 1 lit. c/f, Kinderschutzrichtlinie | Pfarr-Admin | Bis 12 Monate nach Ende der Tätigkeit. **Die Strafregisterbescheinigung selbst wird nicht gespeichert**, nur „vorgelegt am, gesehen von“. ⚖️ (Art. 10 DSGVO) |

> Fristen sind **Vorschläge**. Sie werden in der DSFA mit dem Datenschutzreferenten festgelegt und dann technisch automatisiert (Kap. 11.6).

### 6.3 Datenminimierung pro Funktion

- **Kein Geburtsdatum**, wo das Geburtsjahr oder die Altersgruppe reicht. Das volle Datum nur, wenn für die Veranstaltung nötig (z. B. für die Versicherung, Kategorie „Alter am Lagerbeginn“).
- **Keine Wohnadresse** im Standardprofil, nur bei Bedarf (z. B. Lager-Notfallblatt).
- **Keine Schule, keine Taufdaten, keine Konfession** (anders als im Erstkommunion-Formular, das hier nicht der Zweck ist).
- **Kein Profilfoto bei Kindern.** Avatare aus einem Set statt Fotos.
- **Keine Standortdaten**, auch nicht bei der QR-Rallye.
- **Keine Telefonnummern** anderer Familien sichtbar. Die KJSÖ rät ausdrücklich von WhatsApp-Gruppen ab, in denen alle die Nummern der anderen sehen.
- **Freitextfelder minimieren.** Gesundheitsangaben werden strukturiert erfasst (Kap. 8.3). Ein Freitextfeld „sonstige Hinweise“ gibt es nur mit Hinweistext.

### 6.4 Einwilligungsmanagement

**Gestaffelte Einwilligungen**, nach dem Vorbild des Erstkommunion-Formulars der Diözese Linz. Jede ist einzeln, freiwillig und jederzeit in der App widerrufbar:

| Stufe | Einwilligung | Standard |
|---|---|---|
| F1 | Mein Kind darf bei Veranstaltungen fotografiert werden | aus |
| F2 | Fotos dürfen in der **internen Galerie** für teilnehmende Familien gezeigt werden. Ich verpflichte mich, sie nicht weiterzugeben. | aus |
| F3 | Fotos dürfen im **Pfarrblatt** erscheinen (ohne Namen) | aus |
| F4 | Fotos dürfen auf der **Pfarr-Website** erscheinen (ohne Namen) | aus |
| F5 | Fotos dürfen auf **Social Media der Pfarre / Jungschar** erscheinen (ohne Namen) | aus |
| F6 | Der **Vorname** darf bei Veröffentlichungen genannt werden | aus |
| F7 | Fotos dürfen in der Galerie **auch für alle Familien der Jungschar** gezeigt werden (nur mit F2) | aus |
| G1 | Gesundheitsdaten für **diese Veranstaltung** verarbeiten | Pflicht für die Teilnahme, wenn relevante Angaben gemacht werden (siehe unten) |
| G2 | Gesundheitsdaten **dauerhaft im Familienprofil** speichern (für Gruppenstunden und künftige Anmeldungen) | Vorschlag beim Anlegen, aktiv bestätigen |
| K1 | Push-Benachrichtigungen | aus (Opt-in im Gerät) |

**Technische Regeln:**

- Jede Einwilligung wird mit **Textversion, Zeitpunkt, erteilender Person und Rolle** (Elternteil bzw. jugendliche Person) gespeichert (Art. 7 Abs. 1).
- Der Widerruf ist **so einfach wie die Erteilung**: ein Schalter in der App. Er wirkt sofort, z. B. werden Fotos aus der Galerie ausgeblendet.
- **Voraussetzungen (Entscheidung 1.11.2026):** F2–F7 gelten nur mit F1, F7 zusätzlich nur mit F2, F6 nur mit F1 und mindestens einem von F3–F5. Abwählen von F1 widerruft alles Abhängige.
- **Eine Stelle:** Die Foto-Zustimmung steht im Stammblatt des Kindes (Zeile „Fotos“, Ändern im Dialog), nicht in den Einstellungen. Die Leitung sieht dieselbe Zusammenfassung.
- **Papier:** Eine Papier-Erklärung „Fotos“ erfasst dieselben Punkte (F1–F7).
- **Keine Kopplung:** Die Teilnahme an der Jungschar hängt nie an F1–F7.
- **14–17 Jahre:** F1–F7 gelten **je Punkt** nur, wenn **beide** zugestimmt haben, die jugendliche Person und ein Elternteil (Kap. 4.3, E11). Beide haben eigene Schalter und sehen, was die andere Seite gewählt hat. Widerruft eine der beiden Seiten einen Punkt, gilt er nicht mehr.
- Bei **Textänderungen** wird die Einwilligung neu eingeholt. Bis dahin gilt die alte Version.
- **Zu G1:** Gesundheitsangaben sind freiwillig. Werden welche gemacht, braucht es die Einwilligung. Die App erklärt, warum die Angaben der Sicherheit des Kindes dienen. „Keine Angaben“ ist eine gültige Antwort.

### 6.5 Informationspflichten (Art. 13 DSGVO)

- **Datenschutzinformation in kindgerechter Sprache**, zweistufig: ein kurzer Teil zum Verstehen, darunter der vollständige rechtliche Text. Verweis auf die „Allgemeine Information für den Bereich Pastoral“ der Diözese Linz (dioezese-linz.at/datenschutz).
- Im **Anmeldeprozess** steht an jedem Feld mit sensiblen Daten ein „Warum fragen wir das?“.
- Inhalt: Verantwortlicher, Kontakt der Datenschutzzuständigen, Zwecke, Rechtsgrundlagen, Empfänger (Hoster etc.), Speicherdauer, Rechte, Beschwerderecht. ⚖️ Welche Aufsicht zuständig ist (Kirchliche Datenschutzkommission bzw. staatliche Datenschutzbehörde), formuliert die Diözese.

### 6.6 Betroffenenrechte im Produkt

| Recht | Umsetzung |
|---|---|
| Auskunft (Art. 15) | „Meine Daten“ in der App: alles über mich und meine Kinder einsehen und als **JSON + PDF exportieren** |
| Berichtigung (Art. 16) | Eltern bearbeiten selbst. Was Leiter*innen eintragen (z. B. Protokoll), wird über eine Anfrage berichtigt. |
| Löschung (Art. 17) | „Konto löschen“ mit 14 Tagen Bedenkzeit (Wiederherstellung möglich). Danach endgültig, inklusive Backups im nächsten Rotationszyklus. |
| Einschränkung, Widerspruch | Anfrage an die Datenschutzzuständigen über das App-Formular. Die Bearbeitung wird protokolliert. |
| Datenübertragbarkeit (Art. 20) | Export (s. o.) |
| Widerruf (Art. 7 Abs. 3) | Schalter pro Einwilligung |

**Frist:** Antwort binnen eines Monats. Die App erinnert die Datenschutzzuständigen.

### 6.7 Datenschutz-Folgenabschätzung (DSFA)

**Vorgehen:** Die DSFA erstellt der Betreiber zusammen mit der Pfarre. Freigegeben wird sie vom diözesanen Datenschutzreferenten, **bevor** echte Daten erhoben werden.

**Mindestinhalt (Art. 35 Abs. 7):**

1. Systematische Beschreibung: Zwecke und Datenflüsse aus Kap. 6.2, ein Datenflussdiagramm.
2. Notwendigkeit und Verhältnismäßigkeit: Warum digital? Was wird nicht erhoben?
3. **Risikoanalyse**, Beispiele:

| Risiko | Eintritt | Schwere | Maßnahme |
|---|---|---|---|
| Unbefugter Zugriff auf Gesundheitsdaten (gehacktes Leiterkonto) | mittel | hoch | 2FA verpflichtend für Rollen mit Vault-Zugriff (Passkey empfohlen), Zeitbegrenzung, Zugriffsprotokoll, Feldverschlüsselung |
| Verlust des Lager-Handys mit Offline-Daten | mittel | hoch | Verschlüsselter Offline-Speicher, Gerätesperre Pflicht, Fernsperre, automatische Löschung nach der Veranstaltung |
| Fotos werden aus der Galerie weiterverbreitet | mittel | mittel | Nur mit F2, Verpflichtungshinweis, Wasserzeichen, EXIF entfernen, Sichtbarkeit pro Album, Widerruf blendet sofort aus |
| Kind wird über die App von Fremden kontaktiert | niedrig | sehr hoch | Keine Direktnachrichten, keine Profile mit Fotos, keine öffentliche Suche, geschlossene Gruppen |
| Datenabfluss in ein Drittland (US-Anbieter) | abhängig vom Hoster | hoch | EU-Anbieter, AVV, keine externen CDNs, Fonts oder Tracker |
| Betreiber fällt aus (Ein-Personen-Projekt) | mittel | mittel | Dokumentation, Exportfunktion, Hinterlegung der Zugänge bei der Pfarre, Exit-Plan (Kap. 12.5) |
| KI gibt personenbezogene Daten an den Anbieter | mittel | hoch | Prompt-Filter, UI-Hinweis, Anbieter ohne Training und mit Zero Retention, nur Leiterrolle |

4. Abhilfemaßnahmen und Restrisiko, Dokumentation, Termin für die Überprüfung (jährlich und bei jeder neuen Funktion).

### 6.8 Datenpannen-Prozess

1. **Erkennen:** automatische Alarme (ungewöhnliche Exporte, viele fehlgeschlagene Logins, ungewöhnlich viele Vault-Zugriffe, Zugriffe auf fremde Gruppen) oder Meldung durch Nutzende über „Problem melden“.
2. **Sofort eindämmen:** Konto sperren, Sitzungen widerrufen, Schlüssel rotieren. Der Betreiber hat dafür ein **Runbook**.
3. **Melden:** unverzüglich an die Datenschutzzuständigen der Pfarre. Danach das Formular „Meldung einer Datenschutz-Verletzung“ an den diözesanen Datenschutzreferenten. Die 72-Stunden-Frist nach Art. 33 läuft ab Kenntnis.
4. **Betroffene informieren** (Art. 34), wenn ein hohes Risiko besteht. Der Hub hat dafür eine Funktion „Mitteilung an betroffene Familien“.
5. **Dokumentieren und daraus lernen.**

Die Verpflichtung des Betreibers, Pannen **ohne schuldhaftes Zögern** an die Pfarre zu melden, steht im AVV.

### 6.9 Hosting und Drittlandtransfer

**Grundsatz: Alle Daten und alle Dienstleister in der EU/im EWR, möglichst nicht unter US-Recht (CLOUD Act).** Die KJSÖ-Mini-App liegt auf einem gemieteten Server in Deutschland. Das ist die Messlatte.

| Komponente | Empfehlung | Vermeiden |
|---|---|---|
| Server / Datenbank | **Entschieden (0001):** Cloudflare Workers + D1 mit **EU-Jurisdiktion**. Backend portabel gebaut, damit ein Umzug zu einem EU-Hoster (AT/DE) jederzeit möglich ist. | Datenbanken ohne EU-Jurisdiktion |
| Dateien (Fotos) | Cloudflare R2 mit EU-Jurisdiktion | Externe Foto-Dienste |
| E-Mail-Versand | EU-Anbieter mit AVV | US-Massenmailer |
| Push | Web Push. Der Inhalt ist laut Standard Ende-zu-Ende-verschlüsselt (RFC 8291), läuft aber über die Push-Dienste der Browser- und OS-Hersteller. **Deshalb nur generische Texte** („Neue Info in deiner Gruppe“), nie Namen oder Gesundheitsthemen. | Inhalte im Push-Text |
| Schriften, Skripte, Assets | **Selbst gehostet, wenn es gleich gut geht.** Externe Inhalte (Schriften, Karten, Medien, Standort) sind erlaubt, wo sie gebraucht werden oder am besten passen, aber mit so wenig Daten wie möglich (Entscheidung 0004). | Analytics, Tracker, Social-Media-Plugins, unnötige Datenweitergabe |
| Fehler-Monitoring | Selbst gehostet oder EU, ohne Personendaten im Payload | US-SaaS mit Session-Replay |
| KI (Phase 4) | Anbieter mit EU-Verarbeitung, AVV, **keine Nutzung zum Training**, möglichst Zero Retention | Verbraucher-Chatbots, Konten ohne AVV |

> **Technik-Wahl (Entscheidung 0001):** Frontend auf GitHub Pages (nur statische Dateien, keine Daten), Backend auf Cloudflare mit EU-Speicherort. Ein Restrisiko bleibt, weil beide Anbieter US-Unternehmen sind (CLOUD Act). Für die Gesundheitsdaten in Phase 2 wird das in der DSFA dargestellt und mit dem Datenschutzreferat abgestimmt. Plan B ist ein EU-Hoster für das Backend. ⚖️

### 6.10 Technische und organisatorische Maßnahmen (Art. 32)

**Technisch:**

- TLS überall, HSTS. Daten im Ruhezustand verschlüsselt (Datenträger + **Feldverschlüsselung für den Vault**, Kap. 11.4).
- **E-Mail + Passwort** als Pflicht-Login, **Passkey** empfohlen (Kap. 11.3). Für Rollen mit Zugriff auf sensible Daten ist ein zweiter Faktor **Pflicht**.
- Rechte nach dem Prinzip der geringsten Berechtigung, zeitlich begrenzt. **Mandantentrennung** auf Datenbankebene (Row-Level-Security), schon für eine einzelne Pfarre.
- **Unveränderliches Zugriffsprotokoll** für Vault, Exporte und Admin-Aktionen.
- Backups täglich, verschlüsselt, in einem zweiten EU-Rechenzentrum. Wiederherstellung wird **halbjährlich getestet**. Löschungen wirken nach Ende des Backup-Zyklus (max. 30 Tage).
- Sicherheits-Header (CSP, keine Inline-Skripte), Abhängigkeiten scannen, automatische Updates.
- Rate-Limits, Sperre nach Fehlversuchen, keine Nutzer-Enumeration.
- EXIF- und GPS-Daten werden beim Foto-Upload **serverseitig entfernt**.

**Organisatorisch:**

- **Verpflichtung auf das Datengeheimnis** (§ 6 DSG) für alle Leiter*innen mit Datenzugriff. Die KJS Linz verlangt ohnehin ein „Datenschutzblatt“ der Gruppenleitenden in der Pfarre. Das Onboarding erfasst Datum und Version.
- **Kurze Einschulung** (15 Minuten, in der App): Datenschutz, Fotos, KI, „Was tun bei Handyverlust“.
- Rollen werden **jährlich zum Jungscharjahr-Start** überprüft. Wer nicht mehr aktiv ist, verliert die Rechte.
- Zugänge des Betreibers sind bei der Pfarre hinterlegt (versiegelt bzw. im Passwort-Tresor der Pfarre).

---

## 7. Kinderschutz by Design

Grundlage sind die Kinderschutzrichtlinie der KJSÖ, die Rahmenordnung der Bischofskonferenz, der KJSÖ-Leitfaden „Jungschararbeit online“ (2023) und das Bekenntnis zu verpflichtenden Kinderschutzkonzepten bei Ferienlagern (Juni 2026).

### 7.1 Kommunikationsregeln (technisch erzwungen)

| Regel | Umsetzung |
|---|---|
| **Keine privaten 1:1-Nachrichten zwischen Erwachsenen bzw. Leiter*innen und Kindern** | Es gibt keine Direktnachrichten-Funktion. Kommunikation läuft über **Gruppen-Infos**, die mindestens zwei Leiter*innen und die Eltern sehen. |
| Antworten von Kindern | Nur Reaktionen (👍 / „bin dabei“), kein Freitext-Chat für unter 14-Jährige. |
| Kontakt Leitung ↔ Eltern | Direkt möglich, protokolliert, für die Pfarr-Datenschutzzuständigen auf Anfrage einsehbar. |
| Keine Telefonnummern-Offenlegung | Anders als in WhatsApp-Gruppen sieht niemand die Nummern der anderen. |
| Kein öffentliches Profil, keine Suche nach Kindern | Profile sind nur innerhalb der eigenen Gruppe sichtbar, nur mit Vorname und Avatar. |

### 7.2 Hilfe sichtbar machen

Laut KJSÖ-Kinderschutzrichtlinie sollen Telefonnummern von Beratungsstellen und pfarrlichen Ansprechpersonen gut sichtbar sein. Das Bekenntnis 2026 empfiehlt, die Kontakte von Veranstalter und externen Beschwerdestellen allen Teilnehmenden, Eltern und Mitarbeitenden bekanntzugeben.

**Eine Seite „Hilfe & Sicherheit“, mit einem Tipp von jeder Seite der App aus erreichbar, mit:**

- **147 Rat auf Draht** (anonym, kostenlos, rund um die Uhr)
- Kinderschutzbeauftragte der KJS Linz (Kontakt laut Website)
- Ombudsstelle der Diözese Linz, ansprechen.at (Stabsstelle für Gewaltprävention), Kinderschutzzentren OÖ
- Kinderschutz-Ansprechperson der Pfarre
- In **kindgerechter** und in **Erwachsenensprache**
- Diese Seite wird **ohne Login** angezeigt und **nicht** protokolliert.

### 7.3 Leiter-Onboarding (Voraussetzung für die Freischaltung)

1. Konto mit Passwort und 2FA (Passkey empfohlen).
2. **Verpflichtungserklärung zur Kinderschutzrichtlinie** unterschrieben (Datum erfassen, das Dokument bleibt in der Pfarre).
3. **Grundschulung bzw. Kinderschutzschulung** (mind. 4 Stunden laut KJSÖ) absolviert oder im ersten Jahr geplant.
4. **Erweiterte Strafregisterbescheinigung (Kinder- und Jugendfürsorge)** in der Pfarre vorgelegt. Im Hub wird nur „vorgelegt am / gesehen von“ gespeichert, nie das Dokument.
5. Verpflichtung auf das Datengeheimnis, Einschulung im Hub.
6. Hinweis auf die **Meldung an die KJS Linz** (Gruppenleiter-An- und Abmeldung), als Link, nicht automatisch.
7. Freischaltung durch `pfarr_admin`.

### 7.4 Weitere Schutzregeln

- **Keine Ranglisten, kein Vergleich** zwischen Kindern (Kap. 8.5).
- **Keine Ortung**, keine „Wo ist mein Kind“-Funktion.
- **Galerie:** Grundsätze der Bildauswahl nach der Kinderschutzrichtlinie (keine bloßstellenden, klischeehaften Darstellungen, keine Badebekleidung oder Schlafsituationen). Upload-Checkliste und Freigabe durch eine zweite Leitungsperson.
- **Fotografieren mit dem Handy:** Laut der KJSÖ-Broschüre „Kinderschutz am Ferienlager“ muss klar kommuniziert werden, dass Kinder, die nicht fotografiert werden wollen, auch nicht fotografiert werden. Der Hub zeigt diese Regel beim Öffnen der Kamera-Funktion und in der Leiter-Einschulung.
- **Handy am Lager:** Der Hub unterstützt eine handyfreie Lagerkultur. Für Kinder gibt es dort keine Funktionen, die Bildschirmzeit verlangen. Die Rallye funktioniert auch mit ausgedruckten Karten.

---

## 8. Module im Detail (überarbeitet)

Jedes Modul ist nach demselben Schema beschrieben: **Zweck → Funktionen (MVP / später) → Daten → Schutzmaßnahmen → Abhängigkeiten.**

### 8.1 Termine & Infos (MVP)

- **Zweck:** Ein Ort für alle Termine (Gruppenstunden, Lager, Sternsingen, Mini-Proben) und Infos (Packlisten, Treffpunkte).
- **MVP:** Kalender pro Gruppe, Detailseite mit Ort, Zeit, Mitbringliste und Kontakt der Leitung. **.ics-Abo** pro Gruppe. Infos an die Gruppe mit Lesebestätigung für Eltern.
- **Später:** Erinnerungen per Push, Wetterhinweis für Outdoor-Termine.
- **Daten:** keine Personendaten im Termin.
- **Schutz:** Die .ics-Links enthalten ein **geheimes, widerrufbares Token** und **keine Namen**. Kalender-Abos werden oft in die Clouds von Google oder Apple synchronisiert, deshalb gilt: nur Titel, Zeit, Ort. Push nur generisch.

### 8.2 Eltern-Center & Anmeldung (ab Phase 2, nach DSFA)

- **Zweck:** Anmeldung zu Veranstaltungen mit allen Angaben, die heute auf Papier stehen. Feldauswahl nach den Vorlagen der KJS Linz („Elternbrief mit Anmeldeformular“, „Einverständniserklärung“, „Infoblatt Daten des Kindes“).
- **Funktionen:**
  - Familie anlegen, Kinder als Unterprofile.
  - Anmeldung mit wiederverwendbaren Stammdaten (nur wenn G2 gesetzt ist).
  - Angaben zu Abholung bzw. Heimweg („darf allein nach Hause gehen“), Schwimmfähigkeit, Mitfahrgelegenheit, Zeckenimpfung (Ja/Nein).
  - Einverständnis zu Jugendschutz-Regeln und Lagerregeln (z. B. Handy-Abgabe nach Absprache).
  - **PDF der Anmeldung** für die eigenen Unterlagen der Familie.
  - **Elterninformation vor jeder Medikamentengabe:** Ein Feld „Dauermedikation laut Eltern“ und die Möglichkeit, die Medikamentengabe im Protokoll zu dokumentieren. Laut KJS Linz sind die Eltern vor einer Verabreichung zu informieren.
- **Lager-Vorbereitung als Checkliste:** Die Ferienlager-Checkliste, die Packliste und die Erste-Hilfe-Checkliste der KJS Linz sowie die Lagerleitungs-Checkliste (Voranmeldung, Fixanmeldung, Elternabend, Materialliste, Fotografieren & Filmen) werden als **abhakbare Vorlage** angeboten. Die Inhalte bleiben verlinkt bzw. werden mit Erlaubnis übernommen. Die Packliste geht automatisch mit der Anmeldebestätigung an die Eltern.
- **Keine Bezahlung im MVP.** Lagerbeiträge laufen per Überweisung mit Verwendungszweck, der Hub zeigt nur „bezahlt ja/nein“, manuell gesetzt.
- **Schutz:** Formular in Schritten, „Warum fragen wir das?“ an jedem Feld, Speichern als Entwurf, Abschluss nur durch einen Elternteil.

### 8.3 Notfall- & Allergie-Vault, Lagerküche (ab Phase 2, nach DSFA)

**Sichtbarkeit gestaffelt:**

| Wer | Sieht | Wann |
|---|---|---|
| Eltern | Alle Daten ihres Kindes | immer |
| `kueche` (16+) | **Nur Aggregat**: „12 × vegetarisch, 3 × laktosefrei, 1 × Erdnuss (schwer)“ und Mengenrechner | Veranstaltung −7 Tage bis Ende |
| `kuechenleitung` (18+) | Aggregat, zusätzlich bei **schweren** Allergien **Vorname + Gruppe**, damit die Essensausgabe gezielt erfolgen kann | Veranstaltung −7 Tage bis Ende |
| `gruppenleitung` | **Notfallkarte** (Notfallkontakt, Allergien, Medikamente, Hinweise) der Kinder **der eigenen Gruppe** | **dauerhaft**, solange sie die Gruppe leitet |
| `veranstaltungsleitung` (18+) | **Notfallkarte aller Teilnehmenden** der Veranstaltung | Veranstaltung −3 Tage bis Ende +3 Tage |
| Alle anderen | nichts | – |

**Lager-Modus (offline):**

- Vor der Abfahrt lädt die Lagerleitung das **Lagerpaket** auf ihr Gerät. Es liegt **verschlüsselt** im Browser-Speicher (IndexedDB) und wird mit Passkey bzw. Gerätesperre entsperrt.
- Das Paket hat ein **Ablaufdatum**: Nach Lagerende +3 Tage löscht es sich beim nächsten Öffnen selbst. Ist das Gerät online, löst der Server die Löschung zusätzlich aus.
- **Notfall-Ausdruck** (Papier im versiegelten Kuvert beim Erste-Hilfe-Koffer) als Rückfallebene, mit Vernichtungshinweis.
- **Handyverlust = Datenpanne.** Die App hat dafür einen Knopf „Gerät verloren“, der Sitzung und Schlüssel sperrt und den Pannenprozess startet.

**Allergen-Erfassung:** strukturiert nach den **14 Hauptallergenen** (LMIV Anhang II) plus Ernährungsformen (vegetarisch, vegan, ohne Schwein …), jeweils mit dem Schweregrad „Unverträglichkeit / Allergie / **anaphylaktisch – Notfallset vorhanden**“.

**Küchen-Rechner:**

- Mengen pro Person nach Altersgruppen, Einkaufsliste, Allergen-Ampel pro Gericht.
- **Eigene Rezeptsammlung** („Hofkirchner Klassiker“), selbst geschrieben. Hinweis „Offizielles Angebot: Lagerkochbuch der Jungschar“ mit Link.
- **Resteverwerter** (Phase 4): verarbeitet nur Zutatenlisten, **nie** Personendaten.

### 8.4 Minis: Dienstplan & Tausch (Phase 3)

Der Hub hat einen **eigenen Dienstplan mit Tauschbörse**. Daneben steht der Hinweis „Offizielles Angebot: Mini-App der KJSÖ (einteilung.minis.at)“. Nutzt die Pfarre die Mini-App bereits (E3), wird der Umstieg mit den Mini-Verantwortlichen abgestimmt. Ein Dauerbetrieb beider Systeme nebeneinander würde die Minis verwirren.

**Funktionen:**

- Messen und Dienste anlegen (auch als Serie), Minis tragen sich selbst ein oder werden eingeteilt. Erinnerung per Push bzw. E-Mail.

- Der Plan zeigt **Vornamen** (bei gleichen Vornamen mit Initiale) und ist nur für Minis und Mini-Verantwortliche der Pfarre sichtbar.
- **Tausch:** Ein Mini mit eigenem Konto bzw. die Eltern bei Unterprofilen stellt eine Anfrage → sie geht an **alle** Minis der passenden Gruppe (kein 1:1-Kontakt) → jemand übernimmt → **die Mini-Verantwortlichen bestätigen**.
- Begräbnisse, Taufen, Hochzeiten **nur auf freiwillige Meldung**. Die KJS Linz rät, Kinder bei Begräbnissen nicht zu verpflichten.
- **Veröffentlichung des Plans** (Aushang, Pfarrblatt, Website) nur mit Einwilligung F6 bzw. einer gesonderten Einwilligung. Ohne Einwilligung erscheint „Gruppe B“ statt Namen.

### 8.5 Abenteuer-Pass & Abzeichen (Phase 3)

- **Zweck:** Erinnerungen und Zugehörigkeit, kein Leistungsdruck.
- **Abzeichen** für Meilensteine und Erlebnisse: Mini-Aufnahme, erstes Lager, Sternsingen, Rallye geschafft, Kinderrechte-Aktion, Mini-Jubiläum (nach Jahren, nicht nach Anzahl der Dienste).
- **Nicht:** Zähler „Dienste pro Monat“, Serien („Streaks“), Ranglisten, öffentliche Vergleiche. Das Kind sieht nur den **eigenen** Pass.
- **Verabschiedungs-Ritual:** Beim Austritt kann die Familie den Pass als **PDF-Erinnerung** behalten. Die KJS Linz empfiehlt Abschiedsrituale. Danach werden die Daten gelöscht.

### 8.6 QR-Rallye (Phase 3)

- Leiter*innen erstellen Stationen mit QR-Codes zum Ausdrucken. **Teams mit Fantasienamen**, keine Kinder-Accounts nötig: Ein Team-Gerät (z. B. der Leitung) scannt.
- **Kamera-Auswertung nur lokal**, keine Standortdaten, keine Fotos.
- Fällt auch auf Papier nicht aus (Stationen-Karte als Rückfallebene).
- Ergebnis: ein gemeinsames Abzeichen für alle Teilnehmenden, kein Ranking einzelner Kinder.

### 8.7 Fundbüro (MVP)

- Leiter*innen fotografieren **nur Gegenstände**. Upload-Hinweis: „Keine Personen, keine Namensschilder sichtbar“. Eine Zuschneide- und Unkenntlichmachungs-Funktion ist eingebaut.
- Eltern der betreffenden Veranstaltung sehen die Fotos und klicken „Das gehört uns!“. Die Leitung vereinbart die Übergabe.
- Fundstücke **bleiben, bis die Leitung sie als abgeholt austrägt**. Dabei wird das Foto gelöscht. Hinweis auf Weitergabe an einen Sozialmarkt o. ä. bei sehr alten Fundstücken. (Entscheidung 2026-10-14, vorher 8 Wochen.)

### 8.8 Galerie (Phase 2)

- **Sichtbarkeit pro Album**, von der Leitung gewählt (Entscheidung 2026-10-14, Zuordnung 2026-11-01, #44):
  1. „Nur wer dabei war“ (Standard), braucht F2
  2. „Alle Familien der Jungschar“, braucht F7
  3. „Öffentlich“, ohne Anmeldung, braucht F4 (Website)
  Ein Kind ist nur sichtbar, wenn seine wirksame Zustimmung zur gewählten Stufe passt, sonst wird es ausgeblendet. Die früheren Stufen „alle Familien der Pfarre“ und „alle angemeldeten Familien“ sind in Stufe 2 aufgegangen.
- Fotos von Kindern **ohne F1+F2 werden nicht hochgeladen**. Die Upload-Ansicht zeigt eine Liste „ohne Foto-Einwilligung“ der Veranstaltung.
- **Vier-Augen-Freigabe** vor der Sichtbarkeit.
- EXIF entfernt, Wasserzeichen, Download als bewusste Aktion mit Weitergabe-Hinweis.
- **Fotos bleiben dauerhaft** (Entscheidung 2026-10-14, vorher 12 Monate). Ein Widerruf blendet das Kind sofort aus.
- **Fotos im religiösen Kontext** (Messe, Mini-Aufnahme) sind Art.-9-Daten und werden besonders sparsam ausgewählt.
- **Konzept für Kinder ohne Einwilligung:** Die KJSÖ-Kinderschutzrichtlinie verlangt, vor der Veranstaltung Kinder und Eltern über Fotos zu informieren. Haben einzelne keine Einwilligung gegeben, braucht es ein Konzept. Der Hub unterstützt das mit einer Liste pro Veranstaltung, die nur Fotografierende sehen, und einem farbigen Bändchen oder Sticker-Hinweis für die Praxis vor Ort.

### 8.9 Leiter-Toolbox (MVP: Spielesammlung + Links · Phase 2: Baukasten)

- **MVP: eigene Spielesammlung** mit selbst geschriebenen Beschreibungen (Ziel, Alter, Gruppengröße, Dauer, Material, drinnen/draußen), Filtern und Favoriten. Hinweis „Offizielles Angebot: Spieledatenbank der Jungschar“ mit Link.
- **MVP:** kuratierte Linksammlung zu den offiziellen Angeboten: Spieledatenbank, voll.bunt, KJS-Linz-Material (Vorlagen, Nachtaktionen, Spielgeschichtenmappe), Kinderschutz, Rechtliches & Versicherungen (inkl. Kirchenversicherung), Jungscharhäuser und Lagerquartier, Termine der KJS Linz (Grundschulungen, Minitag).
- **Phase 2: Programmbaukasten**
  - Gruppenstunde planen: Ablauf, Material, Verantwortliche, Spiele aus der eigenen Sammlung oder als Link auf eine externe Quelle.
  - Material-Inventar der Pfarre (Großspiele, Verkleidung) mit Verleih-Status.
- Die Beschreibungen der eigenen Sammlung („Hofkirchner Klassiker“) schreibt das Team selbst und stimmt der Nutzung im Hub zu.
- **Später (Phase 5):** regionaler Materialtausch im Dekanat. Er braucht eine eigene Vereinbarung zwischen den Pfarren, da das eine **mandantenübergreifende** Funktion ist.

### 8.10 Glossar & Glossar-Erklärer „Liturgie erklärt“ (Glossar Phase 3, KI-Erklärer Phase 4)

**Schritt 1 – Glossar (Phase 3):**
- Geprüfte, **kindgerechte Erklärungen** liturgischer Begriffe (Navikel, Thuribel, Ambo, Kredenz …) und Abläufe (Eucharistiefeier, Wort-Gottes-Feier), dazu Mini-FAQ.
- Inhalt: **selbst geschrieben**, angelehnt an die Ministrieren-Seiten der KJS Linz (die verlinkt werden). Fachlich geprüft durch die Pfarre.
- Offline verfügbar, ohne KI nutzbar.

**Schritt 2 – Glossar-Erklärer mit KI (Phase 4):**
- Kinder und Minis stellen eine Frage („Was macht man mit dem Weihrauchfass?“). Die KI sucht den passenden Glossar-Eintrag und **formuliert ihn altersgerecht um**. Rückfragen sind möglich.
- **Nur aus dem Glossar:** Steht etwas nicht drin, sagt der Erklärer das ehrlich („Das weiß ich nicht – frag deine*n Mini-Verantwortliche*n“) und erfindet nichts. Unter jeder Antwort steht der Original-Glossar-Eintrag.
- **Kein freier Chat:** Fragen außerhalb von Liturgie und Ministrieren werden freundlich abgelehnt. Es gibt kein Gedächtnis über die Sitzung hinaus und keinen gespeicherten Gesprächsverlauf.
- Kennzeichnung „Ich bin eine KI“ (Art. 50 AI Act), Eingabefilter gegen persönliche Angaben, Umsetzung siehe Kap. 9.

---

## 9. KI-Konzept („Jungschar-Buddy“)

### 9.1 Einsatzbereich (Phase 4)

| Erlaubt (Leiter*innen ab 18 bzw. freigeschaltete `gruppenleitung`) | Nicht erlaubt |
|---|---|
| Spielgeschichten und Vorlesegeschichten zu einem Thema | **Freier** KI-Chat für Kinder und Jugendliche |
| Lager-Krimis, Postenspiele, Stationen-Ideen | Personenbezogene Daten im Prompt (Namen, Gesundheit, Vorfälle) |
| Entwürfe für Elternbriefe, Pfarrblatt-Berichte (ohne Namen) | Fotos von Kindern an die KI |
| Resteverwerter (nur Zutaten) | Automatisches Veröffentlichen ohne menschliche Prüfung |
| Formulierungshilfe für Einladungen | Beratung in Kinderschutz-, Gesundheits- oder Rechtsfragen (Hinweis auf echte Ansprechpersonen) |

**Für alle Altersgruppen** gibt es den **Glossar-Erklärer** (Kap. 8.10), der nur aus geprüften Glossar-Inhalten antwortet. ⚖️ Vor dem Start prüfen, was der KI-Anbieter in seinen Nutzungsbedingungen zur Nutzung durch Minderjährige vorgibt. Die Pfarre ist dabei Kundin, die Kinder sind Endnutzer*innen.

Für **Jugendliche (14–17)** gibt es frühestens nach einer Evaluierung eine Kreativ-Funktion („Spielidee würfeln“) mit vorgegebenen Bausteinen statt freiem Chat. Vorher muss geprüft werden, welches **Mindestalter** der gewählte KI-Anbieter in seinen Nutzungsbedingungen vorschreibt. ⚖️

### 9.2 Pflichten und Schutzmaßnahmen

- **AI Act Art. 50:** Klare Kennzeichnung „Du arbeitest mit einer KI“. KI-erzeugte Texte werden im Hub als solche markiert. Vor einer Veröffentlichung steht ein Hinweis, die Kennzeichnung beizubehalten bzw. den Text selbst zu überarbeiten.
- **AI Act Art. 4 (KI-Kompetenz):** Die Pfarre muss Maßnahmen zur Förderung der KI-Kompetenz setzen. Eine kurze Einschulung vor der ersten Nutzung (Grenzen, Halluzinationen, Datenschutz) erfüllt das und ist im Hub verpflichtend.
- **Datenschutz:** Ein Eingabefilter erkennt typische Personendaten (Namen aus der eigenen Teilnehmerliste, Telefonnummern, Gesundheitsbegriffe mit Namensbezug) und warnt bzw. blockiert. Keine Speicherung der Prompts über 30 Tage. Ein Anbieter mit **AVV, EU-Verarbeitung, ohne Training auf Kundendaten**.
- **Quellen für die KI (RAG):** **Nur eigene Inhalte** (Hofkirchner Klassiker, eigenes Glossar, Termine und Infos der Pfarre) oder Material mit **schriftlicher Erlaubnis** der KJS. Zusätzlich öffentlich zugängliche **Regelwerke** zum Nachschlagen für Leiter*innen, z. B. die **Wahl- und Geschäftsordnung der KJS Linz**. Dann kann der Assistent etwa erklären, wie der DiLK funktioniert oder wie man dort einen Antrag stellt, mit Quellenangabe. ⚖️ Auch dafür vorab kurz die Erlaubnis der KJS Linz einholen. Die Spieledatenbank, voll.bunt und KJS-Behelfe werden **nicht** ohne Vereinbarung indiziert.
- **Inhaltsregeln:** Systemvorgaben im Sinn der Kinderschutzrichtlinie, z. B. keine Angst-Inhalte. Die KJS Linz weist darauf hin, dass bewusstes Ängstigen von Kindern (Mutproben, Geistergeschichten, Überfälle) strafbar sein kann. Lager-Krimis werden daher kindgerecht ohne Gruselelemente erzeugt.
- **Kosten-Deckel:** Monatsbudget, Limit pro Person.

---

## 10. Rollen- und Rechtematrix (korrigiert)

Legende: ✅ ja · 👁 nur lesen · 👪 über die Eltern · ⏱ nur während der eigenen Veranstaltung · Σ nur aggregiert · ✖ nein

| Funktion | Kind <14 | Jugendl. 14–17 | Eltern | Gruppenleitung | Veranst.-leitung 18+ | Küche | Mini-Verantw. | Pfarr-Admin |
|---|---|---|---|---|---|---|---|---|
| Termine & Infos | 👁 | 👁 | 👁 | ✅ (eigene Gruppe) | ✅ | 👁 | ✅ (Minis) | ✅ |
| Anmeldung | ✖ | 👁 (eigene) | ✅ | 👁 (Teilnehmerliste, Vornamen) | ✅ ⏱ | ✖ | ✖ | 👁 (Anzahl) |
| Notfall- & Allergiedaten | ✖ | 👁 (eigene) | ✅ (eigene Kinder) | 👁 eigene Gruppe, dauerhaft | ✅ ⏱ (alle Teilnehmenden) | Σ ⏱ (+ Vorname bei schwer nur `kuechenleitung` 18+) | ✖ | ✖ |
| Lager-Protokoll | ✖ | ✖ | 👁 (eigenes Kind, auf Anfrage) | ✖ | ✅ ⏱ | ✖ | ✖ | ✖ (nur Datenschutz-Rolle) |
| Galerie | 👪 | 👁 (wenn eingewilligt) | 👁 | Upload | Upload + Freigabe | ✖ | ✖ | Löschen |
| Fundbüro | ✖ | 👁 | 👁 + „gehört uns“ | ✅ | ✅ | ✖ | ✖ | ✅ |
| Mini-Dienste | 👪 | ✅ (eigene) | ✅ (für Kind) | ✖ | ✖ | ✖ | ✅ | 👁 |
| Mini-Tausch | 👪 | ✅ | ✅ | ✖ | ✖ | ✖ | Bestätigen | ✖ |
| Abenteuer-Pass | 👁 (eigener) | 👁 (eigener) | 👁 (Kinder) | Vergabe (eigene Gruppe) | Vergabe | ✖ | Vergabe (Minis) | ✖ |
| QR-Rallye | über Team-Gerät | ✅ (als Team) | ✖ | ✅ erstellen | ✅ | ✖ | ✅ | ✖ |
| Glossar / FAQ | 👁 | 👁 | 👁 | 👁 | 👁 | 👁 | ✅ pflegen | ✅ |
| Glossar-Erklärer (KI) | ✅ (gekoppeltes Gerät) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✖ |
| KI-Kreativ-Assistent | ✖ | ✖ (später evtl. Bausteine) | ✖ | ✅ nach Einschulung | ✅ | Resteverwerter | ✅ | ✖ |
| Rollen vergeben | ✖ | ✖ | ✖ | ✖ | Küche ⏱ zuweisen | ✖ | ✖ | ✅ |

---

## 11. Technische Architektur und Sicherheit

### 11.1 Überblick

```
┌──────────────┐  HTTPS   ┌──────────────────┐        ┌──────────────────────────┐
│  PWA         │─────────▶│  API + AuthZ     │───────▶│  Datenbank (EU)          │
│  (offline-   │◀─────────│  (Rollen, Zeit-  │        │  • Mandant/Pfarre (RLS)  │
│  fähig)      │          │  fenster, Audit) │        │  • Vault: feldverschl.   │
└─────┬────────┘          └───────┬──────────┘        └──────────────────────────┘
      │ verschlüsselter           │                    ┌──────────────────────────┐
      │ Lager-Cache               ├───────────────────▶│  Objektspeicher (EU)     │
      ▼ (Ablaufdatum)             │                    │  Fotos, EXIF entfernt    │
┌──────────────┐                  │                    └──────────────────────────┘
│ IndexedDB    │                  │  Phase 4, nur      ┌──────────────────────────┐
│ (AES-GCM)    │                  └──Leiterrolle──────▶│  KI-Gateway              │
└──────────────┘                     + PII-Filter      │  → KI-Anbieter (EU, AVV) │
                                                       └──────────────────────────┘
```

### 11.2 Empfehlungen

- **PWA** mit Offline-Fähigkeit, installierbar auf Android und iOS, ohne App-Store. Das spart Store-Konten, Altersfreigaben und Store-Richtlinien.
- **Mandantenfähig von Anfang an** (`pfarre_id` an jedem Datensatz, Row-Level-Security). Mehrere Pfarren werden damit eine Konfigurationsfrage, die Pfarrstrukturreform wird beherrschbar.
- **Stack:** GitHub Pages (Frontend) + Cloudflare Workers/D1/R2 mit EU-Jurisdiktion (Backend), siehe `docs/entscheidungen/0001-hosting.md`.
- **Externe Ressourcen nur mit möglichst wenig Daten** (Entscheidung 0004): selbst hosten, wenn es gleich gut geht; sonst erst nach Klick laden, keine Namen oder Kennungen mitschicken, keine Analytics und Tracker. Solange nur unbedingt erforderlicher Speicher genutzt wird, ist kein Cookie-Banner nötig (§ 165 Abs. 3 TKG 2021). Jeder externe Dienst mit Datenübertragung kommt in die Prüfliste (A3).

### 11.3 Authentifizierung

| Wer | Methode |
|---|---|
| Eltern, Jugendliche | Registrierung über Einladung oder Gruppen-Code mit **E-Mail + Passwort (Pflicht)**, damit es immer einen Rückfallweg gibt. Danach **Passkey empfohlen**. „Passwort vergessen“ per E-Mail-Link. Passwörter nur als Hash (Argon2id), Schutz gegen Durchprobieren. |
| Rollen mit sensiblen Daten (Leitung) | Passwort **+ 2FA verpflichtend** (z. B. TOTP), Passkey zusätzlich empfohlen. Sitzung kurz (z. B. 8 Stunden), **Passwort erneut eingeben** vor dem Vault-Zugriff und vor heiklen Aktionen (Massen-Löschung, Ursprungs-Rolle weitergeben, jemanden zum Admin machen). |
| Verknüpfte Konten | Google, GitHub o. Ä. erst **nach** der Anmeldung freiwillig verknüpfbar, als schnellerer Weg. Nur Bereich `openid`, gespeichert wird nur die Kennung des Anbieters. Ersetzt bei der Leitung nicht den zweiten Faktor. Jederzeit lösbar (Entscheidung 0004). |
| Kinder-Unterprofile | Keine eigene Anmeldung. Ein **gekoppeltes Gerät** (QR-Freigabe durch einen Elternteil) mit lokaler PIN-Entsperrung. Kein Login aus der Ferne. |

### 11.4 Vault (Gesundheits- und Notfalldaten)

- **Feldverschlüsselung** auf Anwendungsebene mit Schlüssel pro Pfarre (Envelope Encryption). Die Schlüssel liegen getrennt von der Datenbank (KMS bzw. Secret-Store des EU-Hosters).
- Entschlüsselung **nur im API-Pfad**, der die Rolle, die Gruppenzugehörigkeit bzw. das Zeitfenster der Veranstaltung und den Zweck prüft. Jeder Zugriff landet im Audit-Log.
- **Kopie pro Veranstaltung** (Snapshot zum Anmeldeschluss) mit eigenem Ablaufdatum. Das Elternprofil bleibt davon getrennt.
- Optionaler Ausbau: Ende-zu-Ende-Verschlüsselung für den Lager-Cache (Schlüssel nur auf dem Gerät der Lagerleitung).

### 11.5 Offline-Lagerpaket

- Inhalt: Teilnehmerliste, Notfallkarten, Küchen-Aggregat, Lager-Protokoll (nur Schreiben, Synchronisierung bei Netz).
- Verschlüsselt mit AES-GCM. Der Schlüssel wird vom Server nur für das Zeitfenster ausgegeben und ist an Passkey bzw. Gerät gebunden.
- **Selbstlöschung** nach Ablauf, auch ohne Netz (Ablaufzeit im Paket, beim Öffnen geprüft). Bei Netz zusätzlich ein Löschbefehl vom Server.

### 11.6 Automatisierte Löschung

- Täglicher Job setzt die Fristen aus Kap. 6.2 um. Jede Löschung wird **als Zahl** protokolliert, nicht mit Inhalt.
- Ein **Löschbericht** pro Monat geht an die Datenschutzzuständigen der Pfarre.

### 11.7 Qualität

- Automatisierte Tests für **alle Berechtigungsregeln** (Matrix aus Kap. 10 als Testfälle).
- Vor dem Go-Live und jährlich: Sicherheitsprüfung (Selbsttest nach OWASP ASVS Level 2, ideal ein externer Review).
- Barrierefreiheit: WCAG 2.1 AA, Bedienung mit Screenreader, große Touch-Ziele, einfache Sprache.

---

## 12. Governance, Betrieb und Verantwortung

### 12.1 Beteiligte

| Wer | Aufgabe |
|---|---|
| **Pfarre** (Pfarrleitung) | Verantwortlicher. Auftrag, Freigabe, Benennung von Admin und Datenschutzzuständigen |
| **Diözesaner Datenschutzreferent** | Prüfung, Eintrag ins Verzeichnis, Freigabe der DSFA, Muster-AVV |
| **KJS OÖ** (Team Kinder) | Fachliche Abstimmung, Nutzung von Inhalten und Namen, ggf. späterer Pilot für weitere Pfarren |
| **KJSÖ** | Mini-App (Integration, Funktionswünsche), Spieledatenbank und voll.bunt (Verlinkung, ggf. Lizenz) |
| **Betreiber / Entwickler** | Entwicklung, Betrieb, Sicherheit als Auftragsverarbeiter |
| **Jungschar- und Mini-Team Hofkirchen** | Inhalte, Tests, Rückmeldungen, Einschulung der Eltern |

### 12.2 Namen und Marken

„Katholische Jungschar“, deren Logo und das Ministranten-Logo werden **nur mit Zustimmung** der KJS OÖ bzw. KJSÖ verwendet. Bis dahin wird ein neutraler Projektname genutzt, z. B. „Jungschar-Hub Hofkirchen“ in Absprache. ⚖️

### 12.3 Rolle des Entwicklers (Privatperson)

Wer den Hub privat entwickelt und betreibt, wird **Auftragsverarbeiter** mit eigenen Pflichten und einem **eigenen Haftungsrisiko** (Art. 82 DSGVO). Empfehlungen:

- **Hosting-Vertrag auf die Pfarre** (oder Diözese) abschließen, nicht auf die Privatperson. Der Entwickler betreut den Betrieb im Auftrag der Pfarre.
- **AVV** zwischen Pfarre und Entwickler, Muster der Diözese.
- **Haftungsfragen klären** ⚖️: Gilt die kirchliche Haftpflichtversicherung für ehrenamtliche pfarrliche Mitarbeitende auch für diese Tätigkeit? Rückfrage bei der Kirchenversicherung bzw. beim Jungscharbüro.
- Prüfen, ob die **IT der Diözese Linz (DIT)** Vorgaben oder eine bestehende Plattform hat, die genutzt werden soll.

### 12.4 Pfarrstrukturreform

Die Diözese Linz führt Pfarrgemeinden dekanatsweise zu neuen Pfarren zusammen, jeweils in einem etwa zweijährigen Prozess. **Geklärt (E1):** Gemeint ist **Hofkirchen an der Trattnach** (Bezirk Grieskirchen, Website: pfarre-hofkirchen.at). ⚖️ Zu welchem Dekanat bzw. welcher neuen Pfarre Hofkirchen gehört und wann die Umstellung kommt, ist noch mit der Pfarre zu klären.

**Konsequenzen:**

- Der Verantwortliche wird voraussichtlich während der Projektlaufzeit wechseln, von der Pfarre Hofkirchen zur neuen Pfarre.
- AVV und Einwilligungstexte enthalten eine **Rechtsnachfolge-Klausel**.
- Die Mandantenfähigkeit erlaubt später, weitere Pfarrteilgemeinden derselben Pfarre aufzunehmen. Das kann mehr sein, als ursprünglich geplant war.

### 12.5 Exit-Plan und Ausfallsicherheit

- **Dokumentation:** Betriebshandbuch, Runbooks, Architektur. Die Zugänge sind bei der Pfarre hinterlegt.
- **Export** aller Daten in offenen Formaten (JSON, CSV, PDF).
- **Abschaltplan:** Fällt der Betrieb dauerhaft aus, werden die Familien informiert, ihre Daten exportiert (auf Wunsch) und alles nachweislich gelöscht.
- Der Quellcode liegt in einem privaten Repository mit Zugriff für eine zweite Person der Pfarre.

### 12.6 Weg in die KJS OÖ (nur zur Info)

Soll der Hub später für weitere Pfarren angeboten werden (Phase 5), regelt die **Wahl- und Geschäftsordnung der KJS der Diözese Linz** (Stand Februar 2024) den formalen Weg. Der **Diözesanleitungskreis (DiLK)** beschließt gemeinsame diözesane Vorhaben, und Gruppenleitende haben dort Sitz und Stimme. Die **Diözesanleitung** kann Projektgruppen einsetzen. Für den Hub selbst ist das keine Funktion, sondern nur ein Verweis. Das Dokument dient zusätzlich als Wissensquelle für den KI-Assistenten (Kap. 9.2).

### 12.7 Kosten (Größenordnung, ohne Arbeitszeit)

| Posten | Schätzung |
|---|---|
| EU-Hosting (kleiner Server + Objektspeicher + Backup) | ca. 10–30 € / Monat |
| E-Mail-Versand (EU) | 0–10 € / Monat |
| Domain | ca. 15–30 € / Jahr |
| KI (Phase 4, mit Kostendeckel) | 5–20 € / Monat |
| Optional: externer Sicherheits- oder Rechts-Review | einmalig, je nach Umfang |

Finanzierung über die Pfarre oder die Jungscharkassa, transparent im Pfarrgemeinderat.

---

## 13. Roadmap (neu)

Gebaut wird **ab sofort mit Fantasiedaten**. Die Phasen 1–4 beschreiben die Reihenfolge der Entwicklung. **Phase 0 ist kein Startblock, sondern das Tor vor dem Go-live**: Bevor echte Daten verarbeitet werden und der Hub öffentlich genutzt wird, müssen Pfarre und Datenschutzreferat zustimmen. Zeitangaben sind Richtwerte für ein Ehrenamtsprojekt.

| Phase | Inhalt | Ergebnis / Freigabe | Richtwert |
|---|---|---|---|
| **0 – Freigabe vor dem Go-live** | Gespräch mit Pfarrleitung, KJS OÖ und Mini-Verantwortlichen. Kontakt zum Datenschutzreferenten **mit dem fertigen bzw. vorzeigbaren Hub**. DSFA, AVV, Einwilligungstexte, Datenschutzinformation, Leiter-Verpflichtung. | Freigabe durch Pfarre + Datenschutzreferent, danach Pilot mit echten Daten | vor dem ersten Echtbetrieb, 1–3 Monate Vorlauf einplanen |
| **1 – MVP** | Termine & Infos, .ics-Abos, Fundbüro, Leiter-Toolbox (eigene Spielesammlung + Links), Hilfe- & Kinderschutz-Seite, Konten (Eltern, Leitung), Rollen, Impressum und Datenschutz | Entwicklung mit Fantasiedaten. Nach Freigabe: Pilot mit 1–2 Gruppen, Rückmeldung der Eltern | 2–3 Monate |
| **2 – Anmeldung & Lager** | Eltern-Center, Anmeldung, Familienprofil mit Notfalldaten, Lager-Modus offline, Küchen-Rechner, Galerie, Lager-Protokoll | Entwicklung mit Fantasiedaten. Echtbetrieb erst mit **freigegebener DSFA** und bestandener Sicherheitsprüfung, erstes Lager als Pilot (Papier parallel!) | 3–4 Monate |
| **3 – Minis & Kids** | Eigener Dienstplan mit Tausch, Abenteuer-Pass, QR-Rallye, Glossar | Abstimmung mit den Mini-Verantwortlichen (E3) | 2–3 Monate |
| **4 – KI** | Glossar-Erklärer (alle), Kreativ-Assistent (Leiter*innen), KI-Gateway, PII-Filter, Einschulung, Kennzeichnung, Kosten-Deckel | Nachtrag zur DSFA, Anbieter-AVV | 1–2 Monate |
| **5 – Vorzeigemodell OÖ** | Mehrere Pfarren (Pfarrteilgemeinden), Materialtausch im Dekanat, ggf. Angebot über die KJS OÖ (Weg siehe Kap. 12.6) | Neues Verantwortlichkeitsmodell (Art. 26 oder KJS als Betreiber) | offen |

**Prinzip:** Jede Phase endet mit einer **Retrospektive** mit Eltern und Leiter*innen. Was nicht genutzt wird, fliegt raus.

---

## 14. Offene Entscheidungen

| # | Frage | Wer entscheidet | Auswirkung |
|---|---|---|---|
| E1 | ~~Welches Hofkirchen?~~ **Geklärt:** Hofkirchen an der Trattnach | Projektinitiator | Offen bleibt der Zeitplan der Strukturreform (mit der Pfarre klären) |
| E2 | Ist die Pfarrleitung als Verantwortlicher mit an Bord? | Pfarre | Ohne sie kein Echtbetrieb |
| E3 | Nutzt die Pfarre die **Mini-App** der KJSÖ bereits? | Mini-Verantwortliche | Umstieg auf den eigenen Dienstplan abstimmen |
| E4 | Einwilligung (Art. 9 Abs. 2 lit. a) oder Art. 9 Abs. 2 lit. d für die Gruppenzugehörigkeit? | Datenschutzreferent | Formulare, Onboarding-Ablauf |
| E5 | ~~Hosting-Anbieter und Tech-Stack~~ **entschieden:** GitHub Pages + Cloudflare (EU), siehe Entscheidung 0001 | Betreiber | – |
| E6 | Wer ist `pfarr_admin` und wer Datenschutzzuständige*r? | Pfarre | Vier-Augen-Prinzip |
| E7 | Speicherfristen für Lager-Protokoll und Einwilligungsnachweise | Datenschutzreferent | Löschjobs |
| E8 | Projektname und Nutzung der Jungschar-Marke | KJS OÖ | Branding |
| E9 | Interesse der KJS OÖ am Vorzeigemodell? | KJS OÖ | Phase 5, Finanzierung, Verantwortlichkeit |
| E10 | Haftpflicht-Deckung für den ehrenamtlichen Betrieb | Kirchenversicherung / Pfarre | Risiko für den Entwickler |
| E11 | Foto-Einwilligung bei 14- bis 17-Jährigen: nur die jugendliche Person (Handbuch Diözese) oder zusätzlich ein Elternteil (KJS Linz)? v2 verlangt vorerst beide. | Datenschutzreferent | Einwilligungslogik F1–F6 |

---

## 15. Go-Live-Checkliste (vor der öffentlichen Nutzung mit echten Daten)

**Recht & Governance**
- [ ] Freigabe durch den diözesanen Datenschutzreferenten, Eintrag im Verzeichnis der Verarbeitungstätigkeiten
- [ ] DSFA freigegeben (bei Phase 2: inklusive Vault und Lager-Modus)
- [ ] AVV Pfarre ↔ Betreiber, AVVs mit Hoster, E-Mail-Dienst (und KI-Anbieter)
- [ ] Datenschutzinformation (kurz + vollständig), Nutzungsbedingungen, Impressum und Offenlegung
- [ ] Einwilligungstexte F1–F6, G1–G2 in der finalen Version
- [ ] Datenschutzzuständige*r und Pfarr-Admin benannt
- [ ] Datenpannen-Prozess mit Kontakten und Formular griffbereit
- [ ] Rechtsnachfolge-Klausel (Pfarrstrukturreform)

**Kinderschutz**
- [ ] Hilfe- & Sicherheitsseite mit aktuellen Kontakten
- [ ] Leiter-Onboarding (Verpflichtungserklärung, Schulung, Strafregisterbescheinigung vorgelegt, Datengeheimnis)
- [ ] Keine 1:1-Kanäle zu Kindern, technisch geprüft

**Technik**
- [ ] Berechtigungsmatrix als automatisierte Tests, alle grün
- [ ] Sicherheitsprüfung (ASVS L2) dokumentiert, kritische Funde behoben
- [ ] Backups und Wiederherstellung getestet
- [ ] Löschjobs getestet (Zeitreise-Test mit Testdaten)
- [ ] Keine Drittanbieter-Requests im Frontend (Netzwerk-Mitschnitt geprüft)
- [ ] Lager-Modus: Verschlüsselung, Ablauf, „Gerät verloren“ getestet
- [ ] Barrierefreiheits-Check (Screenreader, Kontrast, Touch-Ziele)

**Menschen**
- [ ] Einschulung der Leiter*innen
- [ ] Elterninfo (Elternabend oder Elternbrief) mit Hinweis: **Papier bleibt möglich.** Niemand wird ausgeschlossen, weil kein Smartphone vorhanden ist.

---

## 16. Quellen

**Katholische Jungschar Österreichs (jungschar.at)**
- Rechtsfragen in der Jungschararbeit: https://www.jungschar.at/jungschargruppe/rechtliche-infos
- Kinderschutz (Richtlinie, Verpflichtungserklärung, vertiefende Kapitel): https://www.jungschar.at/kinderschutz
- Kinderschutzrichtlinie der KJSÖ, Gesamtdokument: https://www.jungschar.at/fileadmin/js/01_Ueber_Uns/Kinderschutz/Kinderschutzrichtlinie_KJSOE_web.pdf
- Vertiefendes Kapitel 6/7 (Maßnahmen in Pfarren: Grundschulung, Verpflichtungserklärung, erweiterter Strafregisterauszug, sichtbare Beratungskontakte): https://www.jungschar.at/fileadmin/js/01_Ueber_Uns/Kinderschutz/Kinderschutzrichtlinie_Vertiefendes_Kapitel_6_7.pdf
- Vertiefendes Kapitel 9 (Kinderschutzschulung, mind. 4 Stunden): https://www.jungschar.at/fileadmin/js/01_Ueber_Uns/Kinderschutz/Kinderschutzrichtlinie_Vertiefendes_Kapitel_9.pdf
- Verpflichtungserklärung: https://www.jungschar.at/fileadmin/js/01_Ueber_Uns/Kinderschutz/Verpflichtungserklaerung_Katholische_Jungschar.pdf
- Kinderschutz am Ferienlager: https://www.jungschar.at/ferienlager/kinderschutz-am-ferienlager
- Bekenntnis zu verpflichtenden Kinderschutzkonzepten bei Ferienlagern (Juni 2026): https://www.jungschar.at/fileadmin/js/01_Ueber_Uns/Kinderschutz/Bekenntnis_Kinderschutz_Ferienlager_Juni2026.pdf
- „Jungschararbeit online – Tipps und Tricks“ (Social-Media-Leitfaden, Mai 2023): https://www.jungschar.at/fileadmin/js/02_Jungschargruppe/Rechtliches/Social_Media-Leitfaden_2023.pdf
- Ministrieren: https://www.jungschar.at/ministrieren · Einteilung: https://www.jungschar.at/ministrieren/einteilung-von-ministrantinnen
- Mini-App (Einteilungs-Tool) und deren Datenschutzerklärung (Art. 26 DSGVO, Server in Deutschland): https://einteilung.minis.at/ · https://einteilung.minis.at/datenschutz
- Spielesammlung / Spieledatenbank: https://www.jungschar.at/jungschargruppe/spielesammlung · https://spiele.wien.jungschar.at/
- voll.bunt: https://vollbunt.jungschar.at/ · Lagerkochbuch: https://www.lagerkochbuch.at/ · Lagerquartier: https://www.lagerquartier.at/
- Datenschutzerklärung jungschar.at: https://www.jungschar.at/datenschutz

**Katholische Jungschar der Diözese Linz (dioezese-linz.at/kjs)**
- Startseite Team Kinder / KJS: https://www.dioezese-linz.at/kjs
- Rechtliches & Versicherungen (Aufsichtspflicht, Altersgrenzen 15/16/18, Fotos, DSGVO, Medikamente, Versicherung): https://www.dioezese-linz.at/institution/8059/jungschar/rechtliches/article/191186.html
- Ministrieren – FAQs (Einteilung in Absprache, Begräbnisse freiwillig, GL ab 15, Minis gehören zur Jungschar): https://www.dioezese-linz.at/institution/8059/ministrieren/grundlagen/article/212415.html
- Ministrieren – Grundlagen / Ideen / Veranstaltungen: https://www.dioezese-linz.at/institution/8059/ministrieren/grundlagen · https://www.dioezese-linz.at/institution/8059/ministrieren/ideen · https://www.dioezese-linz.at/institution/8059/ministrieren/veranstaltungen
- Dank und Wertschätzung für Ministrant*innen: https://www.dioezese-linz.at/kjs/dank-und-wertschaetzung-fuer-ministrantinnen
- Daten & Anmeldung (Gruppenleiter-Meldung): https://www.dioezese-linz.at/kjs/daten-anmeldung
- Kinderschutz / Gewaltprävention: https://www.dioezese-linz.at/institution/8059/home/kinderschutz
- Kinderschutz: Im Anlassfall – was tun?: https://www.dioezese-linz.at/kjs/kinderschutz-im-anlassfall-was-tun
- Dokumentvorlagen (Einverständniserklärung, Elternbrief mit Anmeldeformular, Infoblatt Daten des Kindes): https://www.dioezese-linz.at/institution/8059/jungschar/material/dokumentvorlagen
  - https://www.dioezese-linz.at/dl/NlklJmMJNKlKOJqx4KJK/Vorlage_Einverstaendniserklaerung_docx
  - https://www.dioezese-linz.at/dl/OloqJmMJNKlKOJqx4lJK/Vorlage_Elternbrief_mit_Anmeldeformular_docx
  - https://www.dioezese-linz.at/dl/mNrlJKJKnNLMOJqx4KJK/Infoblatt_Daten_des_Kindes_docx
- Anmeldung zur Erstkommunion und Datenschutz (gestaffelte Foto-Einwilligungen): https://www.dioezese-linz.at/dl/ooopJKJkNonMNJqx4kJK/2027_Anmeldung_zur_Erstkommunion_u_Datenschutz_docx
- Wahl- und Geschäftsordnung der KJS der Diözese Linz (Stand Februar 2024), DiLK-Seite: https://www.dioezese-linz.at/jungschar/dilk · PDF: https://www.dioezese-linz.at/dl/rsLqJLJNNnOJqx4KJK/WGO_2024_Februar_pdf
- Jungscharhäuser in OÖ: https://www.dioezese-linz.at/kjs/jungschar/haeuser
- Ferienlager (Checkliste, Packliste, Erste-Hilfe-Checkliste): https://www.dioezese-linz.at/institution/8059/jungschar/lager
- Lagerleitungs-Checkliste: https://www.dioezese-linz.at/dl/pqOnJKJkkNkOJqx4kJK/08_03_12_lager_checkliste.pdf
- Kinderschutz am Ferienlager (Broschüre): https://www.dioezese-linz.at/dl/oNNtJLJKnMMnJqx4KJK/KJSO_KinderschutzFerienlager_pdf

**Diözese Linz / Kirche in Österreich**
- Handbuch Datenschutz und Datensicherheit in der Diözese Linz (Jänner 2023): https://dioezese-linz.at/dl/rsroJLJOnnlJqx4KJK/Handbuch_Datenschutz_und_Datensicherheit_in_der_Dioezese_Linz_Einzelseiten_pdf
- Datenschutzinformationen der Diözese Linz: https://www.dioezese-linz.at/datenschutz
- Kirchliche Datenschutzverordnung – Rechtsgrundlagen (Österr. Bischofskonferenz): https://www.bischofskonferenz.at/datenschutz/rechtsgrundlagen
- Rahmenordnung „Die Wahrheit wird euch frei machen“ (2021): https://www.ombudsstellen.at/dl/OuKqJKJKLMLkMJqx4KJK/Rahmenordnung_Die_Wahrheit_wird_euch_freimachen_2021_pdf
- Pfarrstrukturreform der Diözese Linz (Beispiel Dekanat Enns-Lorch, Nov. 2025): https://www.dioezese-linz.at/dl/KNqsJKJLoOMNKJqx4kJK/2025_11_09_Pfarrstrukturreform_Auftaktveranstaltung_Enns-Lorch_-_PA_pdf
- Pfarre Hofkirchen an der Trattnach (Website mit Pfarrlogo): http://www.pfarre-hofkirchen.at/
- Logo Kath. Jungschar Diözese Linz (Farbe #019AAA): https://www.dioezese-linz.at/kjs · Gemeindewappen Hofkirchen a. d. Trattnach (Rot/Grün/Silber/Gold): https://www.heraldry-wiki.com/wiki/Hofkirchen_an_der_Trattnach

**Staatliches und EU-Recht**
- DSGVO (VO (EU) 2016/679): https://eur-lex.europa.eu/eli/reg/2016/679/oj
- AI Act (VO (EU) 2024/1689): https://eur-lex.europa.eu/eli/reg/2024/1689/oj · Digital Omnibus zu Art. 4: z. B. https://secureprivacy.ai/blog/eu-ai-act-article-4-ai-literacy-what-sufficient-means-before-the-2026-deadline · zur Anwendung von Art. 50 ab 2.8.2026 z. B. https://www.bakerbotts.com/thought-leadership/publications/2026/september/eu-ai-act-article-50-transparency-obligations-go-live
- DSFA-V der Datenschutzbehörde (BGBl. II Nr. 278/2018): https://www.ris.bka.gv.at/eli/bgbl/II/2018/278
- ULF OÖ – Strafregisterbescheinigung für Freiwillige: https://www.ulf-ooe.at/files/userdata/ulf/Dokumente/Wissensh%C3%A4ppchen/ulf-Wissensh%C3%A4ppchen-Strafregisterbescheinigung-f%C3%BCr-Freiwillige.pdf
- Rechtsinformationssystem (DSG, UrhG, ABGB, ECG, MedienG, TKG 2021): https://www.ris.bka.gv.at

---

*Konzept v2 · erstellt auf Basis des Entwurfs v1 und der genannten Quellen (abgerufen am 13.10.2026) · keine Rechtsberatung, Prüfung durch das diözesane Datenschutzreferat erforderlich.*
