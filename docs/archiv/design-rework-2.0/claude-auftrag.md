# Claude-Auftrag – Redesign Jungschar-Hub mit Higgsfield

Du arbeitest am bestehenden Projekt **Jungschar-Hub**. Dein Auftrag ist ein umfassendes, sorgfältiges visuelles und UX-Redesign auf Basis des vorhandenen Codes und der Bestandsdokumentation. Du darfst vorhandene Funktionen technisch umsetzen/anpassen, aber du darfst keine bestehenden Produktfunktionen, Rechte, Datenbeziehungen, Abläufe oder Sicherheitsregeln stillschweigend entfernen oder verändern.

Der Nutzer hat das Design- und UX-Konzept gemeinsam mit ChatGPT erarbeitet. Die Datei **`Jungschar_Hub_Designbrief.md`** ist die verbindliche Zusammenfassung der Entscheidungen. Lies sie vollständig, bevor du Änderungen machst.

## 1. Verbindliche Arbeitsgrundlage

Prüfe zuerst:
- das gesamte vorhandene Repository und seine Architektur;
- die Bestandsdokumente Teil A (Designsystem/Verhalten), Teil B (Familien-, Jugend-, Mitglieder- und Werkzeugseiten) und Teil C (Leitungs-/Verwaltungsseiten), sofern sie im Arbeitskontext bzw. Repository verfügbar sind;
- die zugehörigen 76 Screenshots, sofern sie verfügbar sind;
- vorhandene Komponenten, Design-Tokens, Routen, Berechtigungsprüfungen, Authentifizierung und Tests.

Die Bestandsdokumente beschreiben den vorhandenen Ist-Stand. Der Designbrief enthält sowohl verbindliche Designentscheidungen als auch ausdrücklich markierte Erweiterungen. Unterscheide diese Kategorien konsequent.

**Wichtig:** ChatGPT hat die Screenshot-Dateien nicht selbst visuell geprüft. Prüfe sie selbst, sofern sie in deinem Arbeitskontext verfügbar sind. Behaupte nicht, eine Datei oder einen Screenshot gesehen zu haben, wenn du keinen Zugriff darauf hattest.

## 2. Was du erreichen sollst

Gestalte den Jungschar-Hub als moderne, freundliche, naturnahe und professionelle Plattform neu. Das bestehende „Wald“-Theme und die KJS-Wiedererkennbarkeit bilden die Grundlage. Bewahre die Identität, verbessere aber Konsistenz, Informationsarchitektur, mobile Bedienung und visuelle Qualität deutlich.

Die Startseite darf eine besondere immersive Naturkulisse haben. Alle anderen Seiten müssen funktional, schnell verständlich und konsistent sein. Verwaltungs- und Leitungsseiten sollen effizient und informationsreich bleiben, ohne steril zu wirken.

## 3. Unverhandelbare Regeln

1. **Keine stillschweigende Funktionsentfernung.** Erstelle zuerst eine Bestandsaufnahme aller bestehenden Routen, Features, Rollen und Rechte. Stelle sicher, dass keine Funktion verloren geht.
2. **Keine stillschweigende Rechteänderung.** Server-seitige Zugriffsprüfungen, Rollen, eingeschränkte Leitungsrechte, Admin-/Ursprungs-Admin-Regeln, Freigaben und Datenschutz bleiben erhalten.
3. **Keine Frontend-Sicherheit.** Das Verstecken eines Buttons ist keine Berechtigungsprüfung. Sensible Daten und Operationen müssen serverseitig geschützt bleiben.
4. **Keine erfundenen Daten oder Rechtstexte.** Bestehende Testdaten klar als solche kennzeichnen. Keine echten Betreiber-, Datenschutz- oder Kontaktinformationen erfinden.
5. **Keine Bildwelt aus beliebigen Stilen.** Alle neu erzeugten Illustrationen müssen eine zusammenhängende Art Direction haben.
6. **Keine UI-Überladung.** Nicht jede Sektion in eine Karte packen. Gute Informationshierarchie und Lesbarkeit sind wichtiger als Dekoration.
7. **Keine ungeprüften großen Umbauten.** Arbeite in nachvollziehbaren, testbaren Schritten. Halte Änderungen klein genug, um Rückschritte erkennen und beheben zu können.
8. **Keine Implementierung offener Produktentscheidungen durch Raten.** Offene Details aus Abschnitt 18 des Designbriefs zuerst dokumentieren. Wo erforderlich, eine nicht-invasive Zwischenlösung nutzen und Rückfrage/Entscheidungsbedarf ausweisen.

## 4. Higgsfield und visuelle Assets

Du hast Zugriff auf Higgsfield über MCP. Verwende die tatsächlich verfügbaren Higgsfield-MCP-Funktionen, um die benötigten eigenen Illustrationen/Assets zu entwickeln. Erfinde keine MCP-Toolnamen oder nicht vorhandenen Funktionen.

Erzeuge eine konsistente Asset-Familie:
- große immersive Natur-/Landschaftswelt für die Startseite;
- thematische Illustrationen für Aktionen, Lager, Ausflüge und Veranstaltungen;
- zusammengehöriges Zelt-, Wimpel-, Wegweiser- und Lagerfeuer-Motiv;
- Illustrationen für Abzeichen/Abenteuer-Pass;
- Platzhalter für Galerie, leere Zustände und Gegenstände.

Vor der Produktion mehrerer Assets: Art Direction definieren und mindestens ein repräsentatives Beispiel in passender Qualität erzeugen/prüfen. Halte Stil, Farbwelt, Licht, Perspektive, Materialanmutung und Detailgrad konsistent. Verwende keine fremden Gruppenfotos. Layouts müssen später echte, mit Einwilligung freigegebene Fotos aufnehmen können.

Für die Startseite darf die Naturwelt über den gesamten Scrollbereich fließend weiterlaufen: ein zusammenhängender Raum mit subtilen Scroll-/Parallax-Effekten, keine voneinander getrennten Hintergrund-Szenen. Inhalte bleiben lesbar. Reduzierte Bewegung und mobile Performance sind verpflichtend; baue eine passende statische/vereinfachte Alternative.

## 5. Designsystem implementieren

Leite aus `Jungschar_Hub_Designbrief.md` ein sauberes, wiederverwendbares Designsystem ab:
- Farb-Tokens und semantische Rollen;
- DM Sans als UI-/Fließtextschrift und DM Serif Display als gezielte Anzeigeschrift;
- konsistente Typografieskala und Zeilenhöhen;
- Radien, Abstände, Rahmen und dezente Schatten;
- Buttons, Formulare, Status-Chips, Filter, Umschalter, Toasts, Dialoge, Bottom Sheets, Empty States und Karten;
- ein einheitliches Icon-System.

Wo die vorhandenen Komponenten funktionieren, verbessere und vereinheitliche sie, statt unnötig parallele Komponenten aufzubauen. Prüfe Kontrast und Lesbarkeit. Das dunkle Petrol bleibt Navigationsgrundlage; Hauptaktionen und Links in Haupt-Petrol; Ocker und Gelb als gezielte Zweitfarben; Rot/Grün nicht als konkurrierende Hauptfarben.

## 6. Navigation und globale App-Struktur

### Mobile

Genau vier Hauptpunkte:
1. Start (normale Konten) bzw. Leitungsraum (Leitungskonten)
2. Kalender
3. Aktivitäten
4. Menü

„Aktivitäten“ ist eine eigene Übersichtsseite mit getrennten Zugängen zu „Aktionen“ und „Minis“. Inhalte und Berechtigungen der beiden Bereiche bleiben getrennt.

Oben rechts: Benachrichtigungsglocke und Profilbild. Kein Kontoname im Kopfbereich. Das Profilbild öffnet ein Dropdown mit größerem Avatar, Name und E-Mail sowie Profil, Einstellungen, Anleitung, Hilfe/FAQ, Feedback & Kontakt, Konto & Sicherheit und Abmelden.

### Desktop

Adaptive Seitenleiste mit drei Zuständen: vollständig (Icons+Labels+Kategorien), kompakt (Icons only), ganz verborgen/eingeklappt mit Wiederöffnen. Kategorien kollabieren; aktive Kategorie öffnet automatisch; Kategoriename und Pfeil haben getrennte Funktionen (Übersichtsseite vs. Ein-/Ausklappen). Präferenz nach Möglichkeit erhalten.

Die neue Informationsarchitektur aus dem Designbrief übernehmen, aber jede bestehende Route und Berechtigung berücksichtigen. Keine zweite Unterseiten-Navigation einführen.

Benachrichtigungen zentral über die Glocke; keine kleinen ungelesen-Marker an jedem Navigationspunkt. Nachrichten nach tatsächlich vorhandenen Typen filtern; Klick führt zum Inhalt und markiert gelesen; „Alle als gelesen markieren“. Auf Mobilgeräten als Bottom Sheet oder Vollbild je nach Platz.

## 7. Seite für Seite umsetzen

Nutze die jeweiligen Abschnitte des Designbriefs als Umsetzungsanforderung. Achte besonders auf:

- **Start:** Begrüßung, nächstes Erlebnis, Aufgaben-Summary mit Dialog/Bottom Sheet, automatisch neueste relevante Neuigkeiten, weitere Erlebnisse. Rollenabhängige Inhalte in einer gemeinsamen visuellen Welt.
- **Leitungsraum:** dringende Aufgaben, Bereiche, nächste sieben Tage; effizient, nicht dekorativ überladen.
- **Kalender:** Listenansicht als Standard; Monatsansicht bleibt gleichwertig; Gruppierungsfarben konsistent; Filter/Kinderauswahl mobil nicht abschneiden.
- **Aktionen:** thematische Titelillustrationen; vorhandene Anmelde- und Kapazitätsfunktionen erhalten.
- **Aktivitäten:** neuer gemeinsamer Einstieg für Aktionen und Minis, Inhalte getrennt.
- **Gruppen:** Gruppen-Dashboard, Kinderliste, Stammblatt, Neuaufnahmen, Gruppenwechsel, Anwesenheit und Jahreswechsel; keine sensiblen Daten in Übersichten offenlegen.
- **Anwesenheit:** Alle auswählen/abwählen, Einzelumschaltung, sofortiges Speichern, Suche und klarer Scope bei gefilterten Treffern. Bei gruppenübergreifenden Veranstaltungen einzelne Gruppenlisten beibehalten; Gesamtübersicht nur für Berechtigte.
- **Abzeichen/Abenteuer-Pass:** spielerischer digitaler Erlebnispass; automatische und manuelle Vergabe sauber unterscheiden; rückwirkende Attendance-Korrektur berücksichtigen.
- **Minis:** digitaler Plan verwaltet nur die Dienstwoche und die eingeteilten Personen, nicht liturgische Aufgaben wie Weihrauch/Leuchter. Dienstwoche Sonntag bis Samstag, ca. fünf Minis, Geschwister möglichst zusammen, ein bis zwei Oberminis. Rollierender Drei-Monats-Vorschlag und alle veröffentlichten Wochen sichtbar. Automatische Planerstellung als Vorschlag, Leitung prüft und veröffentlicht. Algorithmusdetails nur soweit klar spezifiziert implementieren; offene Randfälle dokumentieren. Tausch bezieht sich auf Person/Dienstwoche.
- **Anmeldungsverwaltung:** kompakte Namens-/Gruppen-/Statusliste; Personendetails im Side Panel/Bottom Sheet; Küchenübersicht separat und sensible Namen nur bei Bedarf zeigen, vorhandene Protokollierung erhalten.
- **Galerie:** flexible Bildraster, großer Bildbetrachter, Tastatur-/Wischbedienung, Fotoeinwilligungen strikt beachten.
- **Spielesammlung/Fundbüro:** klare, praktische Karten/Listen und passende Illustrationen.
- **Planen:** Termine und Gruppeninfos in klarer Tab-Struktur. Mehrgruppen-Termine einmal erstellen, für alle gewählten Gruppen anzeigen; Anwesenheit pro Gruppe trennen. Mehrere optionale Dateianhänge in Terminen und Gruppeninfos, mit Uploadstatus und nach Veröffentlichung sichtbaren Unterlagen. Dateitypen/Limits/Sicherheitsprüfung nicht erfinden; technisch sicher und dokumentiert lösen.
- **Verwaltung → Leitung:** kompakte Personenübersicht plus separater Reiter Einladungen. Bestehende Konten einladen, ohne Kontodaten zu ändern; neue Personen registrieren sich selbst. Einladungshistorie für ausstehend/angenommen/abgelaufen/widerrufen erhalten.
- **Verwaltung → Gruppen:** kompakte Liste, bestehende Aktionen und Admin-Sicherheitsabfragen.
- **Verwaltung → Anfragen:** Filter Alle/Löschanfragen/Gruppenauflösungen/Admin-Übergaben/Massen-Löschungen; Hinweise getrennt.
- **Verwaltung → Papierkorb:** kompakte Liste, 30-Tage-Regel und bestehende Rechte erhalten.
- **Protokoll:** chronologische Timeline, Tagesgruppierung, Filter, Routinebündelung, heikle Vorgänge, Kind-Protokoll, Familienfreigabe und Admin-Archiv erhalten.
- **Profil/Konto & Sicherheit:** Menüstruktur und Kontosicherheitsabläufe aus dem Designbrief übernehmen; bestehende Authentifizierung und Sicherheitsmaßnahmen nicht durch UI-Annahmen ersetzen.

## 8. Technik, Sicherheit und Tests

Die Bestandsdokumentation und existierenden Tests sind Ausgangsbasis, nicht optional. Bewahre Architektur und vorhandene technische Anforderungen, sofern nicht nachweislich ein begründeter Änderungsbedarf besteht.

- Prüfe vorhandene Rollen- und Rechteprüfungen sowie jeden sensiblen API-Zugriff. Serverseitige Autorisierung muss jede Aktion abdecken.
- Teste erlaubte und ausdrücklich verbotene Zugriffe je Rolle. Negativtests sind Pflicht.
- Schütze vor SQL-Injection, XSS, CSRF, Brute Force, API-Abuse, Session-Diebstahl, Rechteeskalation, unsicheren Uploads und Fehlkonfiguration.
- Rate Limits, sichere Sessions, Secrets, geeignete Verschlüsselung, Audit-Logs und Backups berücksichtigen.
- Kinderdaten, Fotos, Einwilligungen, Allergien und Notfallinformationen besonders schützen und nur im erforderlichen Umfang anzeigen.
- OWASP Top 10 2025 und ASVS 5.0.0 als Orientierung heranziehen. Vor öffentlichem Release unabhängige Sicherheitsprüfung/Penetrationstest empfehlen. Keine absolute Sicherheit versprechen.
- Barrierefreiheit: Tastatur, Screenreader, sichtbarer Fokus, Labels, Touch-Ziele, Kontrast, Status nicht nur per Farbe, reduzierte Bewegung.
- Keine Animation als einzige Informationsträgerin. Responsive Layouts auf kleinen, mittleren und großen Viewports prüfen.
- Keine unkontrollierten Änderungen an Rollen, Daten oder produktiven Inhalten. Arbeite in nachvollziehbaren Schritten und halte Änderungen prüfbar.

## 9. Vorgehensweise und erwartete Ergebnisse

Arbeite in diesen Phasen und dokumentiere jeweils:

### Phase 1 – Audit und Umsetzungsplan
- Repository und Bestandsdokumente lesen.
- Vollständige Routen-/Feature-/Rollenmatrix erstellen.
- Visuelle Inkonsistenzen, überlappende Komponenten und technische Risiken identifizieren.
- Neue Erweiterungen von vorhandenen Funktionen unterscheiden.
- Ein priorisiertes, seitenübergreifendes Umsetzungsvorgehen vorlegen.
- Falls wichtige Quelldateien oder Screenshots fehlen, dies ausdrücklich nennen.

### Phase 2 – Designsystem und globale Shell
- Tokens, Typografie, gemeinsame UI-Komponenten und Icon-System vereinheitlichen.
- Desktop-Seitenleiste mit drei Zuständen.
- Mobile Vier-Punkte-Navigation.
- Kopfleiste, Profilmenü, Benachrichtigungen, Footer und globale Overlays.
- Prüfen, dass bisherige Routen weiterhin erreichbar sind.

### Phase 3 – Seiten und Inhalte
- Startseite / Leitungsraum.
- Kalender / Aktivitäten / Aktionen / Minis.
- Familien- und Mitgliedsseiten sowie Entdecken-Werkzeuge.
- Gruppen und vollständige Verwaltungsbereiche.
- Profil und Sicherheit.
- Neue Erweiterungen in klar getrennten, überprüfbaren Schritten.

### Phase 4 – Visual Assets
- Higgsfield-Assets generieren, iterieren und optimieren.
- Assets sinnvoll benennen, in Projektstruktur einordnen und mobile/desktop crops prüfen.
- Einheitlichkeit und Austauschbarkeit durch spätere echte Fotos sicherstellen.

### Phase 5 – Qualitätssicherung
- Tests ausführen und ergänzen.
- Alle Hauptrollen und eingeschränkten Rollen durchgehen.
- Mobile und Desktop prüfen.
- Leere Zustände, Fehlerzustände, lange Namen/Texte, kleine Viewports, Tastatur und Reduced Motion testen.
- Sicherheits- und Datenschutzregressionen ausschließen.
- Keine „fertig“-Behauptung für Bereiche, die nur optisch angepasst oder nicht vollständig getestet wurden.

## 10. Kommunikation und Umgang mit offenen Fragen

- Arbeite selbstständig und lösungsorientiert, aber erfinde keine fachlichen Regeln.
- Bei einer kleinen visuellen Unklarheit triff eine konsistente, reversible Designentscheidung und notiere sie.
- Bei einer fachlichen, rechtlichen, datenschutzrelevanten oder berechtigungsrelevanten Unklarheit nicht raten. Dokumentiere die offene Entscheidung und schlage eine sichere Zwischenlösung vor.
- Zeige nach jeder Phase kurz: umgesetzt, noch offen, Tests und bekannte Risiken.
- Keine bloße Konzeptpräsentation als Endergebnis: Ziel ist die tatsächliche Umsetzung im bestehenden Projekt, soweit sicher und spezifiziert. Falls eine Funktion wegen fehlender Produktentscheidung nicht sicher umsetzbar ist, den Rest fertigstellen und diese Funktion klar als offen ausweisen.

**Arbeite jetzt mit Phase 1 – Audit und Umsetzungsplan. Lies den Designbrief und die Bestandsquellen vollständig, prüfe das Repository und erstelle zuerst die Feature-/Rollenmatrix. Beginne danach schrittweise mit der Umsetzung; ändere keine produktkritischen Abläufe, bevor ihre bestehende Semantik verstanden und abgesichert ist.**
