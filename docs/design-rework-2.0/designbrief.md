# Jungschar-Hub – Design- und UX-Brief

**Stand:** 2. November 2026  
**Zweck:** Verbindliche Gestaltungs- und UX-Grundlage für die Überarbeitung des bestehenden Jungschar-Hubs. Dieser Brief beschreibt Zielbild, visuelle Richtung, Navigation, Seitenkonzepte und beschlossene Erweiterungen. Er ist keine Erlaubnis, bestehende Funktionen, Datenmodelle, Rechte oder Sicherheitsregeln eigenmächtig zu verändern.

## 1. Ziel und Leitidee

Der Jungschar-Hub ist die digitale Plattform der Jungschar/KJS-Gruppe Hofkirchen a. d. Trattnach. Er richtet sich an Kinder, Jugendliche, Eltern, erwachsene Mitglieder, Gruppenleiter*innen, Jungschar-Verantwortliche und Admins.

Die App soll freundlich, modern, lebendig und intuitiv wirken. Sie darf Persönlichkeit und eine eigene visuelle Welt haben, soll aber weder kindisch noch steril oder überladen sein. Jüngere Volksschulkinder verwenden häufig noch kein eigenes Smartphone; Jugendliche ab dem Sekundarschulalter sind eine wichtige Zielgruppe für die Selbstbedienung. Gleichzeitig müssen Eltern, ältere Personen und weniger technikaffine Nutzer*innen ohne Erklärungsaufwand zurechtkommen. Keine unnötig riesigen Schriften oder übergroßen Bedienelemente: Lesbarkeit und einfache Orientierung stehen im Vordergrund.

**Leitidee:** eine moderne, naturnahe Jungschar-Plattform mit einer warmen, zusammenhängenden Abenteuerwelt – verbunden mit einer klaren, verlässlichen und professionellen Bedienoberfläche.

Die bestehende KJS-Wiedererkennbarkeit und das offizielle Jungschar-Zeichen bleiben erhalten. Das bestehende Theme „Wald“ ist die gestalterische Basis und wird weiterentwickelt, nicht verworfen.

## 2. Verbindlichkeit und Quellenhierarchie

Es gibt drei Arten von Anforderungen, die im Redesign sichtbar getrennt bleiben müssen:

1. **Verbindliche Designentscheidungen:** die im gemeinsamen Konzept besprochenen und akzeptierten visuellen und UX-Entscheidungen in diesem Brief.
2. **Bestehende Produktanforderungen:** alle vorhandenen Funktionen, Abläufe, Rollen, Rechte, Datenbeziehungen, Datenschutzregeln und technischen Rahmenbedingungen aus dem bestehenden Projekt. Sie bleiben grundsätzlich erhalten, auch wenn ihre Darstellung neu gestaltet wird.
3. **Neue bzw. erweiterte Konzeptideen:** ausdrücklich im Brief als Erweiterung gekennzeichnete Funktionen. Sie sind nicht als bereits implementierter Ist-Stand auszugeben.

Die drei vorhandenen Bestandsdokumente sind wichtige Referenzen:
- **Teil A – Designsystem und Verhalten** (Ist-Stand 1. November 2026)
- **Teil B – Seiten für Familien, Jugendliche, Mitglieder und Werkzeuge**
- **Teil C – Seiten für Leitung und Verwaltung**

Zusätzlich wurden 76 Screenshots als Referenzen dokumentiert. Die Bestandsdokumente beschreiben den Ist-Zustand aus dem Code. Vor einer Umsetzung müssen Repository und verfügbare Screenshots selbst geprüft werden. Keine Screenshots oder Details als visuell geprüft ausgeben, wenn sie nicht tatsächlich geöffnet und angesehen wurden.

Bei Widersprüchen gilt: Bestehende Funktionalität und Berechtigungen nicht stillschweigend verändern. Widersprüche, fehlende Informationen und technisch notwendige Entscheidungen zuerst benennen und möglichst mit einer reversiblen Lösung umgehen. Nur ausdrücklich freigegebene Erweiterungen umsetzen.

## 3. Visuelles Designsystem

### 3.1 Farben

Die vorhandene Farbwelt bleibt erkennbar und wird systematisch vereinheitlicht.

| Rolle | Farbe | Verwendung |
|---|---|---|
| Dunkles Petrol | `#0b4a50` | Navigation, Kopf-/Fußnavigation, dunkle Flächen |
| Haupt-Petrol | `#007883` | Primäraktionen, Links, aktive Rahmen, zentrale Akzente |
| Helleres Petrol | `#019aaa` | unterstützende Flächen und Icons, nicht als Standardtext auf Weiß |
| Helles Petrol | `#d3ecee` | aktive Navigation, Hover, Infoflächen |
| Sehr helles Petrol | `#e6f4f5` | Schrift auf dunkler Navigation |
| Ocker | `#a17d49` | Zweitakzent, Minis, Fortschritt, warme Details |
| Dunkles Ocker | `#6e5226` | lesbare Schrift auf hellen Ockerflächen |
| Helles Ocker | `#f1e7d2` | warme Flächen, sekundäre Hervorhebungen |
| Diözesan-Gelb | `#fdc638` | Hinweise, dringende Aufmerksamkeit, aktive mobile Navigation |
| Wappen-Rot | `#b8312f` | kleine Details, Gefahr und kritische Statusfälle |
| Wappen-Grün | `#3b7a3f` | positive Statusdetails |
| Hintergrund | `#f3f7f6` | allgemeiner Seitenhintergrund |
| Oberfläche | `#ffffff` | Karten, Dialoge, Eingabefelder |
| Haupttext | `#15282a` | Fließtext und Überschriften |
| Sekundärtext | `#4e6567` | ergänzende Informationen |
| Linien | `#d5e3e2` | Rahmen und Trennlinien |

Petrol ist die primäre Markenfarbe. Ocker und Diözesan-Gelb dienen als Zweitfarben. Rot und Grün aus dem Gemeindewappen bleiben vorwiegend Details und Statusfarben, nicht gleichwertige Hauptfarben. Auf gelben Flächen dunkle Schrift verwenden. Status muss zusätzlich zur Farbe durch Text, Symbol oder Form verständlich sein.

### 3.2 Typografie

- **DM Sans:** Fließtext, Navigation, Formulare, Buttons, normale Abschnittsüberschriften und alle funktionalen UI-Texte.
- **DM Serif Display:** gezielter Akzent für Seitentitel, ausgewählte Kartentitel, Begrüßungen und Erlebnis-/Editorial-Bereiche.
- Serifenschrift nicht überall einsetzen. Lesbarkeit und klare Hierarchie haben Vorrang.
- Keine übergroße Typografie. System-Schriftgrößen-Skalierung berücksichtigen.
- Zahlen, Uhrzeiten, Daten und Zähler bei Bedarf tabellarisch ausrichten.

### 3.3 Formen, Karten und Flächen

- Sanft abgerundete, leicht organische Formen; keine übertriebenen Pillen für alles.
- Dezente Schatten nur dort, wo sie Ebenen oder Interaktion erklären.
- Karten gezielt für Aufgaben, Veranstaltungen, Benachrichtigungen, Profile und zusammengehörige Inhalte einsetzen.
- Nicht jeden Inhalt in eine weiße Karte stecken. Galerien, Beschreibungen und redaktionelle Inhalte dürfen offene Flächen nutzen.
- Datenintensive Verwaltungsseiten verwenden kompakte Listen, Zeilen und Tabellen.
- Wiederkehrende Komponenten müssen über alle Seiten konsistent sein.

### 3.4 Icons und Bildsprache

- Eine hochwertige, konsistente Icon-Bibliothek bzw. ein geschlossenes Icon-System verwenden.
- Einheitliche Strichstärke, Proportionen und optische Größe; moderne Line-Icons. Gefüllte Varianten sind für aktive Zustände möglich, wenn sie stilistisch passen.
- Keine zufällige Mischung aus Emojis, Unicode-Zeichen und unterschiedlichen SVG-Stilen. Wo kein gutes Icon existiert, lieber Textlabel oder eigens gestaltetes Icon im gleichen Stil.
- Emojis nicht als reguläre UI-Icons einsetzen. Sie dürfen in begrenzten, bewusst dekorativen Kontexten vorkommen, etwa bei Gruppensymbolen, wenn das bestehende Produkt dies vorsieht.

## 4. Illustrationswelt und Bildkonzept

Es gibt anfangs keine verlässlich verfügbaren eigenen Gruppenfotos. Das Grunddesign muss ohne diese Fotos funktionieren. Eigene, mit den erforderlichen Einwilligungen freigegebene Fotos können später passende Illustrationsflächen ersetzen, ohne dass das Layout neu gebaut werden muss. Keine Stockfotos verwenden, um eine eigene Gemeinschaft vorzutäuschen.

Die Illustrationen sollen als zusammenhängende Bildwelt entstehen, nicht wie voneinander unabhängige KI-Bilder wirken. Vorgesehene Bildfamilien:

1. Eine große, immersive Natur- und Landschaftswelt für die Startseite.
2. Thematische Illustrationen für Aktionen, Lager, Ausflüge und Veranstaltungen.
3. Wiederkehrendes Zelt-mit-Wimpel-, Wegweiser- und kleines-Lagerfeuer-Motiv sowie dezente Naturdetails.
4. Grafiken für Abzeichen, leere Galerien, Empty States und ausgewählte Funktionsbereiche.
5. Illustrative Platzhalterbilder für Bereiche, die später echte Gruppen- oder Aktionsfotos zeigen.

**Stil:** eine Mischung aus glaubwürdiger, räumlicher Naturdarstellung und künstlerischer Vereinfachung. Organische Formen, überzeugende Perspektive, harmonische zurückhaltende Farben, weiches Licht und Schatten. Nicht fotorealistisch überdetailliert, nicht cartoonhaft, nicht beliebige Fantasy. Illustrationen bleiben unterstützend und dürfen Inhalte nicht überdecken.

### 4.1 Immersive Startseitenlandschaft

Die Startseite erhält einen besonderen visuellen Höhepunkt: eine zusammenhängende Naturumgebung, die sich über den gesamten Scrollverlauf erstreckt.

- Eine einzige zusammenhängende Welt, nicht eine Abfolge voneinander unabhängiger Hintergrundbilder oder Szenenblöcke.
- Beim Scrollen verändern sich Ausschnitt und Kameraposition; Vorder- und Hintergrund können sich unterschiedlich bewegen, Details werden nach und nach sichtbar.
- Landschaft kann Wald, sanfte Hügel, Wiese, Wege, Pflanzen, Himmel, Vögel und kleine Tiere enthalten. Das Zelt-/Wimpel-/Wegweiser-/Lagerfeuer-Motiv darf organisch in der Landschaft auftauchen.
- Keine starre Abfolge „Wald → Lichtung → Bach → Lagerplatz“. Übergänge müssen fließend und nachvollziehbar sein.
- Die Welt kann sich im Verlauf vom Himmel bis zu Wiese/Boden und darunterliegenden Erdschichten weiterentwickeln – als ein zusammenhängender visueller Raum.
- Inhalte müssen jederzeit kontrastreich und gut lesbar bleiben. Die Landschaft ist Hintergrund, nicht Hauptinhalt.
- Mobile Performance, reduzierte Bewegung und Geräte mit geringerer Leistung berücksichtigen. Bei `prefers-reduced-motion` keine bewegungsintensiven Effekte erzwingen; eine schöne statische Alternative vorsehen.

## 5. Navigation und globaler Rahmen

### 5.1 Mobile Hauptnavigation – verbindlich beschlossen

Die mobile untere Navigation hat künftig **vier** gleichwertig erkennbare Punkte:

1. **Start** – für normale Konten; **Leitungsraum** – für Leitungskonten.
2. **Kalender**.
3. **Aktivitäten**.
4. **Menü**.

Der Punkt „Aktivitäten“ führt auf eine eigene Übersichtsseite mit zwei klar getrennten Zugängen:
- **Aktionen:** Ausflüge, Lager, Veranstaltungen und Anmeldungen.
- **Minis:** Dienstplan, Diensteinteilung und Tauschmeldungen.

Die Inhalte werden nicht vermischt; nur die mobile Navigation wird zusammengefasst. Die Benachrichtigungsglocke und das Profilbild bleiben zusätzlich oben in der Kopfleiste.

### 5.2 Desktop-Navigation

Adaptive Seitenleiste mit drei Zuständen:
1. Vollständig geöffnet: Icons, Beschriftungen und Kategorien.
2. Kompakte Icon-Leiste ohne Beschriftungen.
3. Vollständig eingeklappt/ausgeblendet, mit klarer Möglichkeit zum Wiederöffnen.

Zustand kann – sofern technisch passend – als persönliche Präferenz erhalten bleiben. Kategorien sind einklappbar; die aktive Kategorie öffnet sich automatisch. Kategoriename navigiert zur Kategorieübersicht, ein eigener Pfeil klappt sie auf bzw. zu. Keine zweite parallele Navigationsleiste auf Unterseiten.

Vorgesehene Informationsarchitektur:
- **Start / Leitungsraum**
- **Kalender**
- **Aktivitäten:** Aktionen, Minis
- **Mein Bereich:** je nach Konto z. B. Meine Kinder, Infos, Abenteuer-Pass oder Meine Daten
- **Entdecken:** Galerie, Spielesammlung, Fundbüro
- **Organisation:** Gruppen, Planen, Verwaltung und weitere Leitungswerkzeuge; nur gemäß Rolle sichtbar

Die genaue Einordnung bereits vorhandener Unterseiten und Links muss mit den bestehenden Routen und Berechtigungen abgeglichen werden. Die Informationsarchitektur darf nicht dazu führen, dass eine Funktion oder ein Zugang verloren geht.

### 5.3 Profil, Benachrichtigungen und Kopfleiste

Rechts oben: zuerst Benachrichtigungsglocke, daneben nur das Profilbild. **Kein ausgeschriebener Kontoname in der Kopfleiste.** Das gilt für Handy und PC.

Das Profilbild öffnet ein Dropdown-Menü. Oben im Menü stehen ein größeres Profilbild, voller Name und E-Mail-Adresse. Danach:
- Profil
- Einstellungen
- Anleitung
- Hilfe & FAQ / Kinderschutz
- Feedback & Kontakt (mit den Wegen Feedback geben, Fehler melden, allgemeine Kontaktanfrage)
- Konto & Sicherheit
- Abmelden

Die Profilseite bietet eine persönliche Übersicht und passende Links zu den eigenen Jungschar-Bereichen. Doppelte Datenanzeigen vermeiden.

**Benachrichtigungen:** Eine zentrale Glocke öffnet eine übersichtliche Benachrichtigungsliste bzw. ein Panel. Mögliche Filter: Alle, Ungelesen, Aufgaben, Infos, Termine/Ereignisse – endgültige Filter anhand der tatsächlich existierenden Nachrichtentypen festlegen. Anklicken führt zum betroffenen Inhalt und markiert die Meldung als gelesen. „Alle als gelesen markieren“ anbieten. Ungelesene Einträge klar, aber zurückhaltend markieren. Keine kleinen ungelesen-Zähler an jeder Navigationskategorie. Auf Mobilgeräten Panel als Bottom Sheet oder Vollbilddarstellung je nach Platz.

### 5.4 Footer und Hilfeseiten

Informationsseiten erhalten einen schlanken Footer mit genau diesen Links:
`Anleitung · Hilfe · Impressum · Datenschutz · Nutzungsbedingungen`

Kontakt nicht als eigenen Footer-Punkt; stattdessen unter „Feedback & Kontakt“ im Profilmenü bündeln. Rechtstexte und Betreiberangaben dürfen nicht erfunden werden.

## 6. Startseite und Startbereiche

### 6.1 Inhaltliche Reihenfolge

1. Begrüßung.
2. Nächste Veranstaltung bzw. nächstes Erlebnis.
3. Aufgaben (kompakte Zusammenfassung, z. B. „3 offen · 1 dringend“).
4. Neuigkeiten/Updates – automatisch der neueste relevante Inhalt, nicht eine manuell festgepinnte Dauerbotschaft.
5. Weitere Erlebnisse entdecken, z. B. Aktivitäten, Galerie, Abzeichen.

Aufgaben werden auf der Startseite zunächst nur kompakt zusammengefasst. Klick öffnet ein Dialog-/Overlay bzw. auf dem Handy ein Bottom Sheet mit der sortierten Aufgabenliste. Nie ungefragt automatisch beim Laden öffnen.

Neuigkeiten können einen wichtigeren aktuellen Beitrag und gegebenenfalls einen kleineren zweiten zeigen; Link zu allen Neuigkeiten.

### 6.2 Rollenabhängige Startinhalte

Inhalte und Schnellzugänge hängen vom tatsächlichen Konto und dessen Rechten ab, bleiben aber in derselben visuellen Welt. Eltern sehen relevante nächste Kindertermine; Jugendliche/Mitglieder ihre eigenen Informationen bzw. Dienste; Leitung erhält den Leitungsraum als Arbeitsdashboard. Eine Leitungsperson mit Elternkonto behält zusätzlich Zugang zu den Familienbereichen.

### 6.3 Leitungsraum

Effizientes Dashboard mit dringenden Aufgaben, klaren Bereichskarten und Terminen der nächsten sieben Tage. Keine dekorativen großen Illustrationen; kleine visuelle Akzente genügen. Hohe Informationsdichte, aber gut lesbar.

## 7. Gemeinsame Interaktions- und Responsive-Regeln

- Mobile-first für Bedienbarkeit und Touch; Desktop darf Informationen dichter darstellen.
- Layout nach Inhalt und verfügbarer Breite wählen: einspaltig für Lesefluss, mehrere Spalten nur dort, wo Vergleich oder Übersicht davon profitieren.
- Keine starren Spaltenzahlen, die bei Zwischengrößen brechen.
- Hauptaktionen sichtbar und eindeutig; seltene oder destruktive Aktionen in Menüs.
- Sofortiges Feedback: Erfolgsmeldung, verständlicher Inline-Fehler, klare Ladezustände, keine verlorenen Formulardaten.
- Leicht umkehrbare Aktionen können sofort erfolgen und „Rückgängig“ anbieten. Kritische oder nach außen sichtbare Aktionen brauchen Bestätigung.
- Einheitliche Dialoge/Bottom Sheets und Toasts.
- Fokusführung, Tastaturbedienung, sichtbarer Fokus, semantische Beschriftungen und Screenreader-Feedback.
- Mindestens gut bedienbare Touch-Ziele, ausreichend Kontrast, Status nie ausschließlich über Farbe vermitteln.
- Reduzierte Bewegung und Alternative für Animationen.
- Bewegungen ruhig und zweckmäßig; keine Hover-Anhebungen/Skalierungen als Standard.

## 8. Kalender

Bestehende Listen- und Monatsansicht bleiben erhalten und werden gleichwertig gepflegt. **Standardansicht ist die Liste.**

- Chronologische Tagesgruppen mit kompakten Terminzeilen: Zeit, Titel, Ort und Gruppenzugehörigkeit.
- Einheitliche Gruppierungsfarben in Liste und Monatsansicht.
- Abgesagte Termine bleiben auffindbar, aber deutlich zurückgenommen und weiterhin als abgesagt erkennbar.
- Aktions-Termine verlinken zur jeweiligen Aktion.
- Filter und Kinderauswahl dürfen am Handy nicht abgeschnitten werden; bei Platzmangel sinnvoll umbrechen oder horizontal nutzbar sein.
- Monatsansicht mit übersichtlichem Raster und darunter/daneben Terminen des ausgewählten Tages.
- Kalender-Abonnement und vorhandene Filter-/Kinderauswahlfunktionalität erhalten.

## 9. Aktivitäten und Aktionen

### 9.1 Aktivitäten-Übersicht

Mobile Navigation führt zu einer gemeinsamen Übersichtsseite mit zwei getrennten Bereichen: Aktionen und Minis. Keine Vermischung ihrer Inhalte.

### 9.2 Aktionskarten und Aktionsdetails

- Jede Aktionskarte erhält im oberen Teil ein großes, thematisch passendes Titelbild bzw. eine Illustration.
- Die Bildwelt ist je Aktion individuell, aber Stil, Bildformat und Kartenaufbau bleiben konsistent.
- Karte zeigt Zeitraum, Titel, Kurzbeschreibung, Anmeldestatus und gegebenenfalls Kapazität/Fortschritt.
- Aktionsdetail mit Titelbild, Beschreibung, Ablauf/Zeitplan, Mitbringliste und klar erkennbarer Anmeldung.
- Desktop: Anmeldebereich gut sichtbar, gegebenenfalls als rechte Seitenleiste. Mobile: Anmeldebereich sinnvoll unter den Informationen.
- Vorhandene Anmeldefunktionen, Status, Kapazitätslogik und Rollenverhalten erhalten.

### 9.3 Leitungsansicht: Anmeldungen und Küche

Die bestehende Leitungsseite ist eine Verwaltungsansicht für eine ausgewählte Aktion. Sie zeigt Anmeldeliste und Kücheninformationen (Ernährung, Allergene/Unverträglichkeiten).

Konzept:
- Kopfkarte zur Aktion mit Titel, Status, Datum, Anmeldeschluss und Kapazitätsfortschritt.
- **Kompakte Anmeldeliste:** Name, Gruppe und Status; Suchmöglichkeit bei Bedarf. Nicht jede Information in der Übersicht zeigen.
- **Personendetails:** Beim Anklicken ein seitliches Panel am Desktop bzw. großes Bottom Sheet/Fenster am Handy. Vollständiger Name, Gruppe, Anmeldestatus und weitere für diese Aktion wirklich relevante Angaben. Nicht automatisch das gesamte sensible Kinder-Stammblatt einblenden.
- **Küchenübersicht separat:** Ernährung zusammengefasst; Allergien/Unverträglichkeiten klar lesbar. Namen zu bestimmten Allergenen nur bei Bedarf einblenden. Bestehende Protokollierung des Zugriffs auf Küchennamen erhalten.
- Bestehende Beschränkungen und Datenschutzregeln für Kinder- und Ernährungsdaten strikt erhalten.

## 10. Mein Bereich, Familien- und Mitgliedsseiten

- Eltern: Meine Kinder, Infos der Leitung und Abenteuer-Pass.
- Jugendliche/Mitglieder: Meine Daten sowie eigene relevante Informationen.
- Leitung mit Elternkonto: sowohl Leitungs- als auch Familienbereiche.
- Profilseite als persönliche Übersicht mit passenden Direktlinks, ohne redundante Datenblöcke.
- Bestehende Stammblattabschnitte, Einwilligungen, Notfallkarte, Abholung, Hinweise und Familienfreigaben inhaltlich und hinsichtlich Zugriffsrechten erhalten.
- Sensible Daten nicht in Kartenübersichten oder Benachrichtigungen unnötig wiederholen.

## 11. Gruppenbereich für die Leitung

Gruppenübersicht ist Einstieg in die Gruppenverwaltung. Von dort gehen wichtige Abläufe auf Detailseiten; kleinere Aktionen können in Dialogen oder Side Panels stattfinden.

### 11.1 Gruppen-Dashboard

Vorgesehene Bereiche:
- Anwesenheit
- Kinder
- Abzeichen
- Neuaufnahmen
- Gruppenwechsel und Jahreswechsel
- Gruppe verwalten

Gruppen-Header zeigt Gruppenname, Symbol, Altersbereich und Leitungspersonen.

### 11.2 Kinderliste und Kinderprofil

- Kinderliste als übersichtliche Karten/Zeilen mit Name und wenigen relevanten Zusammenfassungen.
- „Kind anlegen“ gut sichtbar.
- Keine sensiblen Daten wie Allergien in der Gruppenübersicht; nur mit passender Berechtigung und Einwilligung in den Kinddetails.
- Kinderprofil/Stammblatt in klaren Abschnitten: Stammdaten, Erlaubnisse, Abholung, Notfallkarte, Zustimmungen, Hinweis für die Leitung, Anmerkungen der Eltern und Abenteuer-Pass.
- Desktop: links kompakte Kinderliste, mittig Profil, bei großen Ansichten optionale Sprungnavigation rechts.
- Mobile: eine Spalte, Abschnitte aufklappbar; Stammdaten anfangs offen. Notfallkarte gut auffindbar, aber nicht ungefragt automatisch aufgeklappt.
- Interne Leitungsnotizen und Elternanmerkungen deutlich trennen.

### 11.3 Anwesenheit

- Oben klar sichtbare Aktionen **„Alle auswählen“** und **„Alle abwählen“**.
- Jedes Kind einzeln umschaltbar; jede Änderung wird sofort gespeichert und kann durch erneutes Umschalten korrigiert werden.
- Anwesenheitszahl anzeigen.
- Suche bei großen Gruppen. Bei aktivem Filter muss klar sein, ob „Alle auswählen/abwählen“ nur die sichtbaren Treffer betrifft; beispielsweise „Alle 4 Treffer auswählen“.
- Für Veranstaltungen mit mehreren Gruppen kann ein gemeinsamer Termin angelegt werden; Anwesenheit wird weiterhin getrennt je Gruppe geführt. Berechtigte Organisator*innen dürfen zusätzlich eine Gesamtübersicht sehen. Die Gruppenlisten werden nicht vermischt.

### 11.4 Abzeichen und Abenteuer-Pass

- Verleihoberfläche für Leitung kompakt, mit manueller und automatischer Vergabe.
- Automatische Abzeichen nach verifizierter Teilnahme möglich: z. B. Anzahl besuchter Lager oder Teilnahmen an bestimmten Veranstaltungen/Sternsingen.
- Manuelle Vergabe für besondere Erlebnisse oder Fälle ohne verlässliche Teilnahmeerfassung.
- Manuelle Auswahl kompakt: Abzeichen finden, Kinder auswählen, verleihen.
- Bei rückwirkender Korrektur der Anwesenheit müssen davon abhängige automatische Abzeichen neu bewertet werden. Manuelle Abzeichen dürfen davon nicht ungefragt verändert werden.
- Interne Unterscheidung und Begründung automatische/manuelle Vergabe nachvollziehbar halten.
- Abenteuer-Pass für Kinder/Familien als digitales Abenteuer- oder Entdeckerbuch gestalten: illustrierte Natur-/Abenteuerkarte, Weg, Lagerplatz; Abzeichen als Patches, Stempel oder Fundstücke. Jedes Abzeichen erhält eine eigene stimmige Illustration. Beim Öffnen: Name, Datum und kurze Erinnerungsgeschichte.
- Keine Rangliste oder Punktewettbewerbe. Abzeichen stehen für Erlebnisse, nicht für Fleißpunkte.

### 11.5 Neuaufnahmen und Gruppen-Einladungen

- Übersicht über wartende Anmeldungen und eingehende/ausgehende Gruppenwechsel.
- Normale ausstehende Aufnahme zeigt vollständigen Vor- und Nachnamen, Alter, bisherige Gruppe, Elternname, Anmeldedatum und Status, soweit vorhanden und berechtigt.
- Gruppenwechsel bleiben datensparsam: vor Annahme nur Vorname, Nachnamensinitial, Alter und notwendiger Kontext; kein Vollzugriff auf das Kinderprofil vor Annahme.
- Gruppen-Code zusätzlich durch direkten Link ergänzen. Codes/Links verwaltbar: Gültigkeit verlängern, frühzeitig widerrufen, neuen Code erzeugen (alter Code wird ungültig), Status aktiv/abgelaufen.
- Persönliche Eltern-Einladungslinks ebenfalls verwaltbar.
- EinladungslLandingpage zeigt Gruppenname, Symbol, Altersbereich und Beschreibung.
- Bestehendes Elternkonto mit mehreren Kindern: Auswahl, welches Kind teilnehmen soll; bereits zugeordnete Kinder sichtbar markieren. Ein Elternkonto mit einem Kind: Kind vorauswählen, „Neues Kind hinzufügen“ anbieten.
- Kind bereits in anderer Gruppe: Wechselanfrage; bleibt bis zur Annahme in alter Gruppe.
- Kind bereits in Zielgruppe: klarer Hinweis, kein doppelter Beitritt.
- Jugend-/Mitgliedskonto: persönliche Einladung mit Annehmen/Ablehnen.
- Ohne Konto: Registrierung, anschließend Rückkehr in den Einladungsvorgang.
- **Unterscheidung:** Ein bewusst geteilter persönlicher Gruppen-Einladungslink ist eine tatsächliche Einladung. Nach Annahme ist der Beitritt direkt möglich. Eine gewöhnliche Beitrittsanfrage ohne diesen persönlichen Einladungslink benötigt weiterhin die Freigabe durch die Gruppenleitung. Das ist eine ausdrücklich beschlossene Erweiterung gegenüber dem bisherigen Gruppen-Code-Ablauf, der eine Bestätigung durch die Leitung vorsieht.
- Bei mehreren Kindern eines Elternkontos jeden Beitritt einzeln behandeln; unterschiedliche Ergebnisse sind möglich.

## 12. Minis und Ministrantendienst

### 12.1 Grundprinzip – wichtige fachliche Klarstellung

Der digitale Dienstplan teilt **nur ein, welche Minis in welcher Dienstwoche eingeteilt sind**. Er teilt ausdrücklich **nicht** ein, welches Kind im Gottesdienst Weihrauchfass, Leuchter oder eine andere konkrete Aufgabe übernimmt. Welche Aufgabe wer übernimmt, wird vor Ort in der Sakristei entschieden und kann jedes Mal unterschiedlich sein.

Eine Dienstwoche läuft von **Sonntag bis Samstag**. Pro Woche sind ungefähr **fünf Minis** eingeteilt – abhängig von der Gesamtzahl, damit jede Person ungefähr alle drei bis fünf Wochen an der Reihe ist.

### 12.2 Dienstplanübersicht und Generator – neue Erweiterung, Grundkonzept

- Ein rollierender Plan soll ungefähr drei Monate bzw. rund 13 Dienstwochen im Voraus abdecken.
- **Alle veröffentlichten Wochen bleiben jederzeit sichtbar**, nicht nur die laufende Woche. Familien und Minis sollen langfristig wissen, wann sie eingeteilt sind.
- Der Plan wird automatisch als Vorschlag erstellt und vor Veröffentlichung durch die Leitung geprüft.
- Fairness: Einteilungen möglichst gleichmäßig verteilen und unnötig kurze Abstände vermeiden.
- Geschwister sollen gemeinsam in derselben Dienstwoche eingeteilt werden.
- Pro Woche sollen ein bis zwei Oberminis dabei sein.
- Etwa fünf Minis pro Woche sind ein Richtwert, kein unumstößliches Limit. Wenn Regeln sonst nicht gemeinsam erfüllbar sind, soll das System auf den Konflikt hinweisen und nicht stillschweigend Geschwister trennen oder auf Oberminis verzichten.
- Die Logik für Ausnahmen, Verhinderungen, geringe Gesamtzahl, wechselnde Obermini-Zahl und Veröffentlichung muss vor technischer Umsetzung noch konkretisiert werden. Vorschlag nicht als vollständig spezifizierten Algorithmus ausgeben.
- Bereits veröffentlichte Wochen nicht still und rückwirkend verändern. Ergänzungen am Ende des rollierenden Zeitraums müssen nachvollziehbar sein.

### 12.3 Tauschmeldungen

- Tausch bezieht sich auf die eingeteilte Person und ihre Dienstwoche, nicht auf eine konkrete liturgische Aufgabe.
- Sichtbar trennen: „Warten auf Bestätigung“ und „Noch ohne Vertretung“.
- Bei einem Tauschvorschlag sind betroffene Person, übernehmende Person, Dienstwoche und gegebenenfalls Grund ersichtlich.
- Bestätigung/ Ablehnung mit kurzer Zusammenfassung und geeigneter Rückmeldung; beide betroffenen Personen werden informiert.
- Bei Ablehnung bleibt die ursprüngliche Einteilung erhalten; die Suche nach Vertretung bleibt offen bzw. wird wieder für alle Minis verfügbar, gemäß bestehendem Verhalten.

## 13. Galerie, Spielesammlung und Fundbüro

### 13.1 Galerie

- Albumübersicht mit großen, stimmigen Covers, Titel, Datum, Fotozahl und Sichtbarkeit.
- Eigene illustrative Cover, bis echte freigegebene Fotos vorliegen.
- Albumdetail bildorientiert; flexible Kachel-/Masonry-Anordnung für Hoch- und Querformat.
- Bild groß öffnen; am Handy Wischgesten und sichtbare Pfeile, am Desktop Pfeiltasten links/rechts und sichtbare Bedienelemente; Escape schließt.
- Bestehende Freigabe- und Fotoeinwilligungslogik strikt erhalten: nur explizit freigegebene Fotos, erforderliche doppelte Freigabe durch Leitung, Widerruf blendet betroffene Kinder/Fotos sofort gemäß Produktregeln aus.

### 13.2 Spielesammlung

Luftige, gut lesbare Sammlung mit suchbaren und kategorisierbaren Spielkarten. Illustrationen dürfen Orientierung und Wiedererkennung unterstützen, dürfen aber nicht den Inhalt überladen. Bestehende Such-/Kategorie-Funktionalität erhalten.

### 13.3 Fundbüro

Praktische Übersicht mit klar erkennbaren Gegenständen, Foto-/Illustrationsfläche, Name/Beschreibung und Status. Keine Porträts oder personenbezogenen Bilder als dekorative Ersatzbilder. Bestehende Melde-, Übergabe- und Austrageabläufe erhalten.

## 14. Verwaltung und Leitungswerkzeuge

Der Verwaltungsbereich ist funktional, informationsdicht und professionell, aber nicht steril. Gleiche Designidentität wie die normale App, weniger dekorative Illustration. Status, Zuständigkeit und Aktionen müssen auf einen Blick verständlich sein.

### 14.1 Leitung – Personen und Einladungen

**Personenübersicht:** kompakte Liste mit Suche/Filter, Name, Rolle und Gruppenzuordnung. Bestehende Menüs und Funktionen behalten: Gruppen zuweisen/entfernen, Rolle ändern/entziehen, GL-Rechte einschränken, Aktionszuordnungen bearbeiten und besondere Admin-/Ursprungs-Admin-Regeln.

**Einladungsverwaltung – neue Erweiterung:** eigener Reiter neben Personen. Suche/Filter für Ausstehend, Angenommen, Abgelaufen und Widerrufen. Verlauf aufbewahren; angenommene, abgelaufene und widerrufene Einladungen verschwinden nicht aus der Historie. Bei Annahme wird die Person zusätzlich ganz normal in der Personenliste geführt.

**Neue Leitung einladen – zwei Wege:**
- Existierendes Konto anhand Name/E-Mail suchen, einladen, Benachrichtigung in App und per E-Mail. Bestehende Kontodaten bleiben; Rolle wird erst nach Annahme ergänzt.
- Neue Person anhand Name/E-Mail einladen. Person registriert sich selbst, wählt ihren normalen Kontotyp und nimmt anschließend die Einladung an. Keine Konten oder Passwörter stellvertretend anlegen.

Rolle und Gruppe getrennt erfassen: GL benötigt eine oder mehrere konkrete Gruppen; Verantwortliche und Admin sind organisationsweit und benötigen keine Gruppenauswahl.

### 14.2 Gruppenverwaltung zentral

Kompakte Listenansicht statt großer Karten: Gruppensymbol, Name, Altersbereich, Kinderzahl, Leitungspersonen und ggf. Status „ohne Leitung“/„Auflösung beantragt“. „Gruppe anlegen“ gut erreichbar. Bestehende Aktionen in geeignetem Menü: Bearbeiten, leere Gruppe löschen, Gruppe mit Kindern auflösen, nur Admin zusätzlich samt Kindern löschen (mit bisherigen Sicherheitsabfragen). Zugang zu „Nicht zugeordnet“ unter der Liste erhalten.

### 14.3 Anfragen

Thematisch gruppierte Vorgänge mit einer Filterleiste:
- Alle
- Löschanfragen
- Gruppenauflösungen
- Admin-Übergaben
- Massen-Löschungen

„Alle“ zeigt alle Abschnitte; ein gewählter Filter zeigt nur diese Art. Vorgänge kompakt, mit Status/Frist und relevanter Aktion. Dringende/überfällige Fälle dezent klar markieren. Hinweise (z. B. Kinder ohne Gruppe, Volljährige ohne eigenes Konto) als separaten Bereich darstellen und ausdrücklich nicht wie automatische Löschaufträge behandeln.

### 14.4 Papierkorb

Schlichte, kompakte Liste mit Eintragstyp, gelöschtem Objekt, Löschzeitpunkt, handelnder Person und verbleibender Frist. Bestehende 30-Tage-Frist beibehalten. Verantwortliche können nur ansehen; Wiederherstellung ausschließlich durch Admins und wie bisher ohne zusätzliche Rückfrage, sofern die Regeln dies erlauben. Klarer Leerzustand.

### 14.5 Protokoll

- Chronologische Zeitleiste statt Tabelle; nach Tagen gruppieren.
- Filter: Person, Kind, Gruppe, Zeitraum (7 Tage/30 Tage/1 Jahr) und „Nur heikle Aktionen“.
- Am Handy Filterauswahl hinter einem gemeinsamen Filterknopf bündeln.
- Routineaktionen desselben Typs bei Bedarf zusammenfassen und einzeln aufklappbar machen.
- Kritische Vorgänge wie Löschungen, Rechteänderungen und Freigaben deutlich, aber sachlich markieren.
- Kind-Protokoll zeigt alle gespeicherten Einträge zum Kind einschließlich Archiv; Familienfreigabe kann erteilt und zurückgenommen werden. PDF-Download erhalten.
- Archiv nur für Admins; JSON-Export und bestehende Regeln für endgültige Löschung alter Einträge erhalten.

## 15. Konto & Sicherheit

Konto & Sicherheit ist eine eigene, gut strukturierte Einstellungsseite mit folgenden Bereichen:
1. Persönliche Kontodaten: Profilbild, Name/Anzeigename und E-Mail.
2. Passwort ändern.
3. Verknüpfungen und Anmeldemethoden: Passkeys (freiwillig), verknüpfte Konten, Geräte und aktive Sitzungen; einzelne Sitzungen abmelden können.
4. Kontolöschung als klar abgegrenzter Gefahrenbereich am Ende.

**E-Mail ändern:** neue E-Mail eingeben und mit aktuellem Passwort bestätigen. Keine zusätzliche Bestätigungsmail an die alte oder neue Adresse als Voraussetzung. Die Änderung wird übernommen; an die alte Adresse geht eine Sicherheitsbenachrichtigung mit Option „Das war nicht ich“, um die Änderung rückgängig zu machen und ein neues Passwort zu setzen.

**Passwort ändern:** aktuelles Passwort, neues Passwort, neues Passwort wiederholen. Passwort-Reset-Link sowohl am Login als auch im Passwortbereich; Reset über E-Mail-Link und anschließende Neuvergabe. Benachrichtigung über Passwortänderung.

**Passkeys:** freiwillige zusätzliche Anmeldemöglichkeit.

**Zwei-Faktor-Authentifizierung:** als mögliche spätere Erweiterung mit kompatibler Authenticator-App betrachten. E-Mail-Benachrichtigungen allein gelten nicht als vollständige 2FA.

**Kontolöschung:** Folgen erklären; aktuelles Passwort eingeben; Konto wird deaktiviert, mit 90-Tage-Wiederherstellungsfenster und E-Mail-Link. Wiederherstellung auf zwei Wegen: Wiederherstellungsantrag der betroffenen Person mit Admin-Freigabe oder direkte Wiederherstellung durch Admin innerhalb der Frist. Frist pausiert, solange ein Wiederherstellungsantrag bearbeitet wird. Keine endlose Verlängerung durch wiederholte Anträge; Ablehnung und neuer Antrag müssen nachvollziehbare zeitliche Grenzen haben. Wiederherstellungslinks zeitlich begrenzen und einmalig für die tatsächliche Aktion verwenden; bloßes Öffnen/Vorschau darf sie nicht verbrauchen (E-Mail-Sicherheitsprüfer/Linkscanner berücksichtigen).

## 16. Sicherheit, Datenschutz und technische Leitplanken

Diese Anforderungen haben denselben Stellenwert wie UX und visuelle Qualität. Das Redesign darf sie nicht schwächen.

- Server-seitige Berechtigungsprüfung für jede sensible API-/Datenoperation; nicht nur Elemente im Frontend verstecken.
- Deny-by-default und Least-Privilege-Prinzip. Keine Daten oder Funktionen bei fehlender Berechtigung.
- Schutz vor SQL-Injection, XSS, CSRF, API-Missbrauch, Brute Force, Session-Diebstahl, Rechteeskalation, unsicheren Uploads und Fehlkonfigurationen/abhängigen Schwachstellen.
- Sichere Authentifizierung und Sitzungsverwaltung, Rate Limits, Secrets schützen, geeignete Verschlüsselung bei Übertragung und Speicherung, sensible Änderungen protokollieren, Backups/Wiederherstellung.
- Automatisierte Berechtigungstests, auch negative Fälle: jede Rolle muss bei nicht erlaubten Daten/Aktionen tatsächlich abgewiesen werden.
- Datenminimierung, verständliche Sichtbarkeitseinstellungen, besondere Vorsicht mit Kinderdaten und Fotos, transparente Einwilligungen sowie Korrektur-/Löschmöglichkeiten.
- Vor öffentlicher Freigabe unabhängige Sicherheitsprüfung/Penetrationstest. OWASP Top 10 2025 und ASVS 5.0.0 als Orientierung berücksichtigen.
- Keine absolute Sicherheitsgarantie behaupten. Ziel ist ein systematisches, überprüfbares Sicherheitsniveau; keine Veröffentlichung mit ungelösten kritischen Problemen.
- Rechtstexte, Betreiberangaben und tatsächliche Datenverarbeitung nicht erfinden.

## 17. Neue bzw. erweiterte Konzepte – klar als solche behandeln

Folgende Punkte gehen über die Bestandsbeschreibung hinaus oder verändern bewusst den bisherigen Ablauf. Sie müssen in Planung und Umsetzung als Erweiterung gekennzeichnet bleiben:
- Vier statt fünf Punkte in der mobilen Hauptnavigation; Aktionen und Minis unter einer eigenen Aktivitäten-Übersicht.
- Zentraler Benachrichtigungsbereich mit Glocke und ohne Navigations-Badges an jeder Kategorie.
- Neue Profilmenü-Struktur sowie separate Konto-&-Sicherheit-Seite.
- Immersive, über den gesamten Startseiten-Scroll verlaufende Naturkulisse.
- Automatische Neuigkeiten auf der Startseite statt statisch fixierter Mitteilung.
- Einheitliche thematische Titelillustrationen für Aktionskarten.
- Mehrgruppen-Termine: ein gemeinsamer Termin für mehrere Gruppen; Anwesenheit bleibt pro Gruppe getrennt, Gesamtübersicht nur für berechtigte Organisator*innen.
- Dateianhänge für Termine und Gruppeninfos: mehrere optionale Dateien, Upload-/Dropzone, Dateiname/Typ/Größe/Fortschritt, vor dem Versand entfernen/ersetzen, nach Veröffentlichung verwalten; in Termin-/Info-Detail anzeigen und öffnen/herunterladen. Benachrichtigungen verlinken zum Inhalt statt Dateien einzubetten. Uploadlimits, erlaubte Dateitypen, Sicherheitsprüfung und Aufbewahrung später technisch spezifizieren.
- Automatische Abzeichen nach nachgewiesener Teilnahme plus rückwirkende Neuberechnung bei Korrektur der Anwesenheit.
- Gruppen-Einladungslink als tatsächliche Einladung mit direktem Beitritt nach Annahme; normale Beitrittsanfrage/Code ohne persönlichen Einladungslink benötigt weiterhin Leitungsfreigabe.
- Vollständige Einladungsverwaltung samt Verlauf für Leitungspersonen.
- Minis-Dienstplan als rollierender, automatisch vorgeschlagener 3-Monats-Plan mit Geschwister- und Obermini-Regeln. Details der Algorithmik sind noch nicht abschließend spezifiziert.
- Kompakte Teilnehmerliste mit zusätzlicher Personendetailansicht.
- Filterleiste in der Verwaltung → Anfragen.

## 18. Noch offene Details / keine stillschweigende Annahme

Die folgenden Punkte sind nicht vollständig ausdefiniert und dürfen nicht frei erfunden oder unbemerkt als beschlossen behandelt werden:
- Exakte Logik, Ausnahmen und Randfälle des automatischen Minis-Dienstplans (Verhinderungen, Ausfälle, minimale Anzahl, Verteilung bei ungerader Geschwisterzahl, Umgang mit zu wenigen Oberminis usw.).
- Exakte Kategorien und Regeln für Benachrichtigungsfilter, abhängig von tatsächlich existierenden Nachrichtentypen.
- Technische Uploadgrenzen, Dateitypen, Speicher-/Löschfristen und Sicherheitsprüfung für die neuen Dateianhänge.
- Rechtliche Formulierungen/Verantwortlichkeiten, die nur anhand der realen Betreiber- und Datenverarbeitungsinformationen festgelegt werden können.
- Feinheiten der Informationsarchitektur dort, wo eine neue Navigation bestehende Routen und Sonderrechte berührt.

Bei diesen Themen: bestehendes Verhalten erhalten, offene Entscheidung dokumentieren und keine stillschweigende Produktregel erfinden.

---

# Anhang A – kompakte Abnahmekriterien

Ein Entwurf/Redesign ist erst dann stimmig, wenn:
- die KJS-Wiedererkennbarkeit und das „Wald“-Theme erkennbar bleiben;
- Typografie, Farben, Radien, Abstände, Statusanzeigen, Dialoge und Buttons einheitlich sind;
- Desktop-Seitenleiste drei Zustände besitzt und mobil genau vier Hauptpunkte verwendet;
- Startseite eine konsistente, performante, reduzierte-bewegungsfähige Naturwelt nutzt;
- alle vorhandenen Bereiche und Funktionen weiterhin erreichbar sind;
- alle bestehenden Rollen-/Rechteunterschiede und Datenschutzregeln unverändert wirken;
- neue Funktionen als Erweiterungen gekennzeichnet sind;
- mobile Bedienung, Tastatur, Screenreader, Kontrast und Skalierung berücksichtigt werden;
- die Leitungs-/Verwaltungsansichten professionell und datenorientiert bleiben;
- Illustrationen als zusammenhängende Bildwelt gestaltet sind und später durch echte freigegebene Fotos austauschbar bleiben;
- keine kritischen Sicherheits- oder Datenzugriffsregeln durch UI-Änderungen umgangen werden.
