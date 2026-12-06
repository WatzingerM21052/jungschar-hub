# Rework P9e2: Plan offline und PWA-Grundgerüst

**Stand:** 16. November 2026 · Vorgänger: P9e (#133) · Issue: #40

Der Jungschar-Hub soll ohne Netz starten und sich wie eine App installieren lassen. Manifest, Icons und Farbe sind schon eingebunden; es fehlt der Service Worker. Die Testversion hat kein Backend (#38): Alle Daten stecken im App-Paket. Sobald das Paket zwischengespeichert ist, läuft die ganze App offline, auch der Minis-Plan.

## Entscheidungen

| ID       | Punkt           | Entscheidung                                                                                                                                                                                                                                   |
| -------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-P9e2-1 | Technik         | Der eingebaute Service Worker von SvelteKit (`src/service-worker.ts`), kein `@vite-pwa/sveltekit`: keine neue Abhängigkeit, volle Kontrolle darüber, was gespeichert wird.                                                                     |
| E-P9e2-2 | Umfang          | Gespeichert wird das ganze App-Paket (Seiten, Skripte, Stile, Schriften, Icons, Bildwelt). Ein eigener Speicher nur für den Minis-Plan kommt erst mit dem Backend.                                                                             |
| E-P9e2-3 | Aktualisieren   | **Hinweis mit Knopf** (Projektinitiator 16.11.): „Neue Version verfügbar“ mit „Aktualisieren“. Erst der Klick schaltet um und lädt neu. Nie von selbst, damit keine Eingabe verloren geht.                                                     |
| E-P9e2-4 | Installieren    | **Abschnitt „App installieren“ in den Einstellungen** (Projektinitiator 16.11.): Knopf, wo der Browser die Installation anbietet; sonst eine kurze Anleitung. Kein Hinweis auf der Startseite.                                                 |
| E-P9e2-5 | Offline-Anzeige | **Marke „Offline“ in der Kopfleiste** (Projektinitiator 16.11.) neben „Testdaten“, nur solange keine Verbindung besteht. Ein Tipp darauf erklärt den Zustand.                                                                                  |
| E-P9e2-6 | Datenschutz     | Der Service Worker speichert nur eigene, statische Dateien per GET. Fremde Adressen und spätere Server-Antworten fasst er nicht an. Für das Backend steht in der Prüfliste: eigener Speicher für Server-Daten, der beim Abmelden geleert wird. |

## 1. Service Worker

- **Datei:** `src/service-worker/index.ts` (eigene `tsconfig.json`), gebaut von SvelteKit. Die Liste der Dateien kommt aus `$app/manifest` (`immutable`, `assets`), die Version aus `$app/env`.
- **Installieren:** Alle Dateien des Pakets kommen in den Speicher `hub-<version>`. Schlägt eine Datei fehl, gilt die Installation als gescheitert und wird beim nächsten Besuch wiederholt.
- **Aktivieren:** Speicher anderer Versionen werden gelöscht. Der neue Service Worker wartet, bis die Seite ihm „übernehmen“ schickt (E-P9e2-3); nur beim allerersten Besuch übernimmt er sofort (`clients.claim`), damit die App gleich offline bereit ist.
- **Anfragen:** Die Regel ist eine reine Funktion (`lib/pwa/strategie.ts`), damit sie ohne Browser testbar ist:
  - nicht GET, fremde Herkunft oder außerhalb des App-Pfads: der Service Worker greift nicht ein;
  - Datei aus dem Paket: aus dem Speicher (die Namen der Build-Dateien enthalten einen Hash, sie ändern sich nie);
  - Seitenaufruf (Navigation): die gespeicherte Startseite als App-Hülle, die im Browser zum Pfad leitet. Die einzelnen vorab gebauten Seiten werden nicht gespeichert: GitHub Pages leitet Pfade wie `/leitung` (Datei und Ordner gleichen Namens) um, und eine fehlende Antwort ließe die ganze Installation scheitern. Kein Netz nötig;
  - alles andere: Netz, ohne Speicherung.
- **Anmeldung in der Testversion:** bleibt wie bisher im `sessionStorage`. Offline startet die App daher mit der Login-Seite, wenn der Tab neu ist; das Einloggen selbst braucht kein Netz.
- **Entwicklung:** Im Dev-Server ist der Service Worker aus. Er läuft nur im gebauten Stand (Vorschau, GitHub Pages).

## 2. Aktualisieren

- **Anmelden des Service Workers:** von Hand in `lib/pwa/zustand.svelte.ts` (die automatische Registrierung von SvelteKit ist aus), damit die App den Zustand kennt.
- **Prüfen:** beim Start und jedes Mal, wenn die App wieder in den Vordergrund kommt (`visibilitychange`), höchstens einmal je Stunde.
- **Hinweis:** Wartet eine neue Version, erscheint über der unteren Navigation (Handy) bzw. unten rechts (PC) eine Leiste: „Neue Version verfügbar.“ mit dem Knopf „Aktualisieren“ und einem Schließen-Knopf („Später“). Sie ist ein `role="status"`-Bereich, verdeckt keine Bedienelemente und bewegt sich nicht bei Hover.
- **Klick auf „Aktualisieren“:** Die Seite schickt „übernehmen“, der neue Service Worker wird aktiv, die Seite lädt einmal neu.
- **„Später“:** Die Leiste verschwindet bis zum nächsten Start.

## 3. Installieren

Einstellungen, neuer Abschnitt „App installieren“ (zwischen „Benachrichtigungen“ und „Fotos“):

| Lage                                              | Anzeige                                                                                        |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Browser bietet die Installation an                | Knopf „Installieren“. Er öffnet den Dialog des Browsers.                                       |
| Schon installiert (App läuft als eigenes Fenster) | „Der Jungschar-Hub ist auf diesem Gerät installiert.“ mit Häkchen-Icon.                        |
| iPhone oder iPad                                  | Anleitung in zwei Schritten: „Tippe unten auf Teilen“, „Wähle Zum Home-Bildschirm“.            |
| Sonst                                             | „Im Menü deines Browsers findest du ‚App installieren‘ oder ‚Zum Startbildschirm hinzufügen‘.“ |

Darunter immer ein Satz: „Installiert startet der Jungschar-Hub wie eine App und funktioniert auch ohne Internet.“

## 4. Offline-Marke

- In der Kopfleiste neben „Testdaten“, nur solange `navigator.onLine` falsch ist: Icon und das Wort „Offline“ (Farbe ist nie die einzige Information).
- Ein Tipp öffnet die übliche Erklärung (Wortschatz-Eintrag `offline`): „Du hast gerade keine Internetverbindung. Du siehst den zuletzt geladenen Stand. Sobald du wieder verbunden bist, verschwindet der Hinweis.“
- Trefferfläche 44 px wie beim Testdaten-Badge. In der schmalen Kopfleiste (390 px) dürfen Wortmarke, „Testdaten“, „Offline“, Glocke und Profilbild nicht umbrechen oder überlaufen: Unter 480 px zeigt die Marke nur das Icon (der Name bleibt als `aria-label`), das Testdaten-Badge verliert solange sein ⓘ; unter 375 px weicht das Badge der Marke ganz.

## 5. Aufbau

| Einheit                             | Aufgabe                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------ |
| `src/service-worker/index.ts`       | Installieren, Aktivieren, Anfragen nach der Strategie beantworten        |
| `lib/pwa/strategie.ts`              | Reine Funktionen: Anfrage → `paket`, `seite` oder `nichts`; Install-Lage |
| `lib/pwa/zustand.svelte.ts`         | Service Worker anmelden, wartende Version, Installation, Online/Offline  |
| `components/AktualisierungsHinweis` | Leiste „Neue Version verfügbar“                                          |
| `components/OfflineMarke`           | Marke in der Kopfleiste                                                  |
| `components/AppInstallieren`        | Inhalt der Karte „App installieren“ in den Einstellungen                 |

## Nicht in P9e2

Push-Nachrichten, Hintergrund-Synchronisation, das verschlüsselte Lager-Paket (Konzept Kap. 11.5), der Speicher für echte Server-Daten (#38), ein Installations-Hinweis auf der Startseite.

## Tests

- `strategie.spec.ts`: alle drei Ergebnisse, App-Pfad mit und ohne Basis (`/jungschar-hub`), fremde Herkunft, POST, Seitenaufruf mit und ohne gespeicherte Seite.
- Komponenten: `OfflineMarke` (erscheint und verschwindet mit den Ereignissen `offline`/`online`, Erklärung öffnet), `AktualisierungsHinweis` (sichtbar bei wartender Version, „Aktualisieren“ ruft die Übernahme, „Später“ schließt), Einstellungen (vier Lagen des Abschnitts).
- E2E `offline.e2e.ts` (Service Worker erlaubt): App laden, warten bis der Service Worker bereit ist, Netz trennen, neu laden: Startseite, Minis-Plan und Einstellungen erscheinen (als Elternteil, wie in allen E2E), die Marke „Offline“ steht in der Kopfleiste und verschwindet mit dem Netz. Alle anderen E2E laufen weiter ohne Service Worker (`serviceWorkers: 'block'`), damit sie einander nicht beeinflussen.
- Von Hand geprüft (16.11.): echter Update-Ablauf im gebauten Stand (alte Version geladen, neu gebaut, Hinweis erscheint, „Aktualisieren“ lädt neu, alter Speicher gelöscht).
- Vor dem Push: Prettier, ESLint, svelte-check, `icons.spec.ts`, `glocke.svelte.spec.ts`.
- Sichtung in Brave (PC) und bei 390 px: Kopfleiste mit Marke, Leiste „Neue Version“, Abschnitt in den Einstellungen. Dabei auf Ausrichtung, gleiche Abstände und unverzerrte Icons achten.
