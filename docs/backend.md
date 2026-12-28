# Backend

Plan für das Backend (`apps/api`, Hono auf Cloudflare Workers). Stand 27.12.2026: Es gibt den **Testraum** für erfundene Daten ([Entscheidung 0005](entscheidungen/0005-testraum-am-server.md)). Dazu kommt das **Einloggen** mit E-Mail und Passwort für das Testkonto ([Entscheidung 0007](entscheidungen/0007-einloggen.md)) mit zweitem Faktor ([0008](entscheidungen/0008-zweiter-faktor.md)) und Passkeys ([0009](entscheidungen/0009-passkeys.md)), sowie **Einladungen und Rollen** ([0010](entscheidungen/0010-einladungen-und-rollen.md)) und als erster Bereich mit echten Tabellen und Rechten **Gruppen und Kinder** ([0011](entscheidungen/0011-rechte-gruppen-und-kinder.md)).

**Lokal starten:** `apps/api/.dev.vars.example` nach `.dev.vars` kopieren (`PFEFFER` dort ist nur für den eigenen PC), in `apps/api` einmal `npx wrangler d1 migrations apply jungschar-hub --local` und fürs Einloggen `npm run testkonto:lokal -- test@example.org "ein langes Passwort"`, dann im Hauptordner `npm run dev:api` und `npm run dev:web`.

## Speicher

- **Strukturierte Daten** (Konten, Termine, Texte, Einstellungen): Cloudflare D1 mit EU-Jurisdiktion.
- **Fotos, Videos, Anhänge:** Cloudflare R2 mit EU-Jurisdiktion, Backblaze B2 als Ausweichlösung für große Mengen. Der Dateizugriff liegt in einer eigenen Schicht, damit sich der Anbieter ganz oder teilweise wechseln lässt.
- Fotos werden beim Hochladen verkleinert, Videos bekommen eine Längengrenze.
- Begründung und Alternativen: [Entscheidung 0001](entscheidungen/0001-hosting.md). Anbieter und Datenflüsse: [datenschutz.md](datenschutz.md).

## Aufbau

- Die D1-Datenbank ist mit `--jurisdiction=eu` angelegt (23.12.). Es gibt zwei getrennte Räume: Testdaten und echter Betrieb ([0014](entscheidungen/0014-test-und-betrieb-getrennt.md)).
- **Inhalte ohne Personen** (Termine, Aktionen, Spiele, Rezepte …) liegen als Datensätze im Raum und gehen über `/api/inhalte` ([0015](entscheidungen/0015-echtes-konto-gleiche-app.md)).
- **Alles mit Kindern** hat eigene Tabellen und eigene Wege, die Rechte stehen im SQL jeder Abfrage (`kindrechte.ts`): Gruppen, Kinder und Notfallkarten ([0011](entscheidungen/0011-rechte-gruppen-und-kinder.md)), Anmeldungen ([0016](entscheidungen/0016-anmeldungen.md)), Küchenübersicht ([0017](entscheidungen/0017-kuechenuebersicht.md)), Anwesenheit und Abzeichen ([0018](entscheidungen/0018-anwesenheit-und-abzeichen.md)), verschickte Elternbriefe und Infos samt Lesestand und Zusagen ([0019](entscheidungen/0019-elternbriefe-und-infos.md)), Minis-Dienstplan ([0020](entscheidungen/0020-minis-dienstplan.md)).
- **Das Fundbüro** hat ebenfalls eigene Tabellen, weil jedes Konto sich melden kann und Namen nur die Leitung sieht ([0023](entscheidungen/0023-fundbuero.md)).
- **Alben der Galerie** auch: Der Server schickt jedem Konto nur, was für es freigegeben ist, „Nur wer dabei war“ über die Anmeldungen der Aktion ([0024](entscheidungen/0024-galerie.md)).
- **Archiv:** kein eigener Speicher, nur ausgetragene Fundstücke kommen über `/api/fundbuero/archiv` dazu ([0025](entscheidungen/0025-archiv.md)).
- **Feedback & Kontakt:** `/api/feedback`, schreiben darf jedes Konto, lesen nur Admin und Verantwortliche ([0026](entscheidungen/0026-feedback.md)).
- Welche Bereiche schon angeschlossen sind, steht in [STAND.md](STAND.md).
- Die Regeln in `lib/verwaltung/` und die Prüfungen in `lib/eingaben.ts` gelten im Backend genauso.

## Sicherheit (Pflicht vor echten Daten)

Bevor echte Daten kommen, wird das Backend gezielt gegen alle gängigen Angriffe gehärtet und geprüft (am besten nach OWASP Top 10 und OWASP ASVS Stufe 2). Das Frontend allein ist noch kein Schutz: Jede Regel aus `lib/verwaltung/` und `lib/eingaben.ts` muss der Server selbst durchsetzen.

- **SQL-Injection:** nur vorbereitete Abfragen mit Parametern (D1 `prepare().bind()`), nie Text in SQL zusammenbauen. Eingaben mit Schema (z. B. Valibot/Zod) prüfen, auch Längen und Formate.
- **Brute Force und Konto-Übernahme:** Ratenbegrenzung je Konto und je IP (Login, Passwort vergessen, Einladungscodes, 2FA), schrittweise Wartezeit, Hinweis an die betroffene Person. Passwörter mit Argon2id (oder scrypt), Prüfung gegen bekannte geleakte Passwörter, 2FA für die Leitung, Passkeys (Entscheidung 0004). Gleiche Antwort bei „Konto gibt es nicht“ und „falsches Passwort“.
- **Sitzungen:** Cookies mit `HttpOnly`, `Secure`, `SameSite=Lax` oder `Strict`, kurze Laufzeit, neue Sitzungs-ID nach dem Login, Abmelden auf allen Geräten.
- **Rechte (IDOR):** Bei jeder Anfrage prüft der Server, ob dieses Konto genau dieses Kind, diese Gruppe oder diesen Termin sehen oder ändern darf. Nie der ID aus der URL vertrauen.
- **CSRF:** SameSite-Cookies und zusätzlich Origin-Prüfung oder Token bei allem, was schreibt.
- **XSS und Kopfzeilen:** strenge Content-Security-Policy (SvelteKit `kit.csp`), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS, `frame-ancestors 'none'`. Heute gibt es im Code kein `{@html}` und kein `innerHTML` (geprüft 6.12.), das soll so bleiben.
- **Uploads (R2):** Dateityp am Inhalt prüfen, nicht nur an der Endung, Größe begrenzen, Bilder neu kodieren (Metadaten wie GPS entfernen), privat speichern und nur nach Prüfung der Sitzung ausliefern, nie als HTML (Entscheidung 0028).
- **Geheimnisse:** nur als Wrangler-Secrets, nie im Repo; Schlüssel regelmäßig tauschen.
- **Abhängigkeiten:** `npm audit` und Dependabot in der CI, Updates regelmäßig.
- **Protokoll und Missbrauch:** Sicherheitsereignisse (Logins, Rechte-Änderungen, Exporte) ins Protokoll, ohne Gesundheitsdaten im Log. Warnung bei auffälligen Mustern.
- **Datensparsamkeit und Verschlüsselung:** Notfall- und Gesundheitsdaten nur für Berechtigte, zusätzlich verschlüsselt speichern. Speicherfristen (E7) automatisch durchsetzen.
- **Prüfen:** vor dem Go-live ein eigener Sicherheits-Durchgang mit Tests für jede Rechte-Regel (auch „darf nicht“), ein automatischer Scan (z. B. OWASP ZAP) und idealerweise ein zweites Paar Augen. `SECURITY.md` aktuell halten.

## Wochenordnung und eigene Bilder

- **Gottesdienste aus der Wochenordnung der Pfarre** (geklärt 30.11.): Die Pfarre veröffentlicht **jede Woche ein PDF** auf https://www.dioezese-linz.at/pfarre/4132/leben/gottesdienst (erreichbar über https://www.dioezese-linz.at/hofkirchen-trattnach → „Zur Wochenordnung“). Dort stehen die aktuelle Woche und die zwei Wochen davor, die neueste oben. Linktext: „Download Wochenordnung KW 49 2026 (30.11.2026-06.12.2026)“, manchmal mit Zusatz. Die Download-Adresse (`/dl/<Token>/49_Woche_2026_NEU_1_pdf`) ändert sich jede Woche und lässt sich nicht vorhersagen, darum den Link immer aus der Liste lesen. Einen iCal- oder RSS-Feed gibt es nicht.
  - **Aufbau des PDFs** (Seite 1 hat eine Textebene, Seite 2 enthält nur Plakate): Kopfzeile „49.Woche: 30. November – 06. Dezember 2026“. Danach ein Block je Tag mit Wochentag, Datum („01. Dez. 2026“) und Heiligen- oder Festtag. In jedem Block stehen Zeilen der Form `06.00 RORATE (Wtgdl. Marianne Huber)` bzw. `19.00 VORABENDGOTTESDIENST (Pfarrprov. Franz Wild)`, also Uhrzeit, Art in Großbuchstaben und Leitung in Klammern. Darunter folgen Messintentionen mit `→`. Manchmal stehen Nebentermine in einer rechten Spalte (z. B. „18.30 Treffen pfarrlicher Besuchsdienst“), und es gibt auch Termine ohne Gottesdienst (ROSENKRANZGEBET, EUCHARISTISCHE ANBETUNG). Ministrantinnen und Ministranten stehen **nicht** im PDF.
  - **Datenschutz:** Die Intentionen nennen Verstorbene und Familien mit Namen. Übernommen werden nur Datum, Uhrzeit, Art und Festtag, **keine Intentionen**. Das echte PDF kommt nicht als Testdatei ins Repo; für Tests wird eine Fassung mit erfundenen Namen gebaut.
  - **Umsetzung (eigenes Paket, mit Backend):** Ein Abruf im Backend liest wöchentlich die Liste, lädt das neueste PDF, zieht den Text heraus und legt die Gottesdienste als **Vorschläge** im Minis-Plan an. Die Minis-Leitung bestätigt sie und teilt dann ein. Rückfall: PDF selbst hochladen. Ein direkter Abruf aus dem Browser scheitert an CORS. Der Zerleger ist reines TypeScript und wird mit Tests abgesichert. Wenn sich das Layout ändert, meldet er „nicht erkannt“ statt still falsche Termine anzulegen. Bis dahin gilt die Vorbelegung nach Wochenordnung (Sa 19:00, So 9:30, Do 19:00, 1. Do 18:30 Anbetung).
- **Überall Vorlage oder eigenes Bild.** Seit 27.12. bei Aktionen, Alben und Fundstücken, seit 28.12. in der Ideenkiste ([0028](entscheidungen/0028-eigene-bilder.md)), der Rest folgt. Wo es Bilder oder Icons gibt (Abzeichen, Spiele, Fundsachen, Aktionen, Alben, Gruppen …), wählt man entweder eine Vorlage oder lädt ein eigenes Bild hoch bzw. macht ein Foto. Wer keines hat, nimmt eine Vorlage. Gemeinsamer Baustein: `BildAuswahl`. Dazu kommen später mehr Vorlagen (Wunsch vom 30.11.).

## Vorgemerkt aus dem Frontend

- PDF des Kind-Protokolls: `kind-protokoll-geschickt` wird heute vor dem Erzeugen der Datei protokolliert. Im Backend erst erzeugen bzw. verschicken, dann protokollieren.
- Admin-Übergabe: Vollzug als zeitgesteuerter Job, Mail-Versand echt. Widersprechen und Zurückziehen serverseitig gegen die Frist prüfen (ein offener Tab über den Vollzugstag geht heute noch).
- Anmeldung nach [Entscheidung 0004](entscheidungen/0004-anmeldung-und-externe-dienste.md).
- Ein Benutzerkonto hat Rollen (Leitungsperson, Eltern-Konto). Die wirkende Rolle ergibt sich je Anfrage aus dem Bereich, genau wie heute `bereichBetreten`. Meldet eine GL mit Eltern-Konto ihr Kind auf einer gemeinsamen Seite zu einer Aktion an, läuft das als Eltern-Konto.
- `demo.gelesen` (gelesene Infos) gilt heute global, im Backend je Konto.
