# Design Rework 2.0 – Routen-, Feature- und Rollenmatrix

**Stand:** 6. November 2026 · **Code-Basis:** `main` = `f6eede4` (#90, reine Doku; die Code-Aussagen aus `14a096f` gelten unverändert)
**Gehört zu:** [audit.md](audit.md) §3.

> **Wichtig:** Es gibt kein Backend (audit.md §2). „Wo geprüft“ nennt **Frontend-Funktionen und Tests**, nie Serverschutz. Die Matrix beschreibt, was die Testversion heute zeigt und erlaubt. Sie ist die Vorlage für die Rechteprüfungen in Backend #38.

**Legende Spalte „Art“:**
- **bestehend:** Gibt es heute im Code. Das Rework darf es nicht verlieren.
- **§17:** Erweiterung laut Brief §17. Sie muss als solche gekennzeichnet bleiben.
- **neu:** Steht im Brief, aber nicht in §17, und fehlt im Code (z. B. Footer, Profilmenü-Einträge).

---

## 1. Die zehn Rollen

| # | Rolle | Testkonto (`lib/demo/konten.ts`) | Wirkende Rolle (`demo.rolle`) | Besonderheit |
|---|---|---|---|---|
| 1 | Eltern | Familie Berger | `eltern` | Familienbereich, Kinder anmelden, Infos, Abenteuer-Pass |
| 2 | Jugend 14–17 | Sophie | `jugend` | eigene Daten, darf `sichtbarkeitSetzen` nur für sich |
| 3 | Mitglied ab 18 | Elias | `jugend` | „Ich“-Bereich, koppelt die eigenen Eltern (`infoElternAktionen`) |
| 4 | GL | Sarah (Wichtel) | `leitung` | GL-Rechte nach `GlRecht` |
| 5 | GL mit Elternkonto | Katrin (Füchse, Mutter von Ben) | `leitung` bzw. `eltern` je nach Bereich | `bereichBetreten` bestimmt die wirkende Rolle (#79) |
| 6 | eingeschränkte GL | **kein Testkonto**, entsteht durch „Rechte einschränken“ (Admin) | `leitung` | `glRechtFehlt(recht)` sperrt einzelne Aktionen |
| 7 | eingeteilte GL | **kein Testkonto**, `demo.einteilungen = []`, entsteht durch `EinteilungAnlegen` | `leitung` | sieht Kinder fremder Gruppen nur am Stichtag (`teamDarfKind`) |
| 8 | Verantwortliche | Theresa, Veronika | `leitung` | `istVerwaltung`: Verwaltung, Protokoll, Übergaben |
| 9 | Admin | **kein Testkonto „Admin ohne Ursprung“**, entsteht durch „Zum Admin ernennen“ | `leitung` | `istAdmin`: Papierkorb wiederherstellen, Rechte einschränken, Auflösen |
| 10 | Ursprungs-Admin | Johanna (`ursprung: true`) | `leitung` | Admin ernennen/herabstufen, Ursprung weitergeben (mit Passwortfeld) |

**Ohne Login frei:** `/einloggen`, `/anmelden` (→ `/einloggen`), `/hilfe` (`lib/demo/freieSeiten.ts`).

---

## 2. Routen

Spalte „Ziel (Brief §5)“: Ort in der neuen Informationsarchitektur. Vorschlag, die Feinheiten sind nach Brief §18 offen.

| Route | Sichtbar für | Wo geprüft | Art | Ziel (Brief §5) |
|---|---|---|---|---|
| `/einloggen` | alle (frei) | `freieSeiten.ts` | bestehend | bleibt, eigener Rahmen ohne Navigation |
| `/` | alle außer Leitung als Start | `+page.svelte` verzweigt per `demo.rolle` (`eltern`/`jugend`/`leitung`) | bestehend | Punkt 1 „Start“ |
| `/kalender` | alle eingeloggten | Filter: Kind (Eltern), Gruppe (Leitung), „meine Kinder“ (GL mit Elternkonto) | bestehend | Punkt 2 „Kalender“ |
| `/aktionen` | alle eingeloggten | Varianten per `demo.rolle` (`leitung`, `jugend`) | bestehend | Aktivitäten → Aktionen |
| `/aktionen/[id]` | alle eingeloggten | Anmeldeknopf zeigt nur „Noch nicht verfügbar“; Leitung: Link zur Anmeldeliste | bestehend | Aktivitäten → Aktionen |
| `/minis` | alle eingeloggten | **keine Rollenprüfung** in den Aktionen (siehe §4) | bestehend | Aktivitäten → Minis |
| — `/aktivitaeten` | — | — | **§17** | Punkt 3 „Aktivitäten“ (neue Übersicht) |
| `/spiele` | alle eingeloggten | — | bestehend | Entdecken |
| `/fundbuero` | alle eingeloggten | Austragen nur in der Oberfläche für `demo.rolle === 'leitung'` | bestehend | Entdecken |
| `/galerie` | alle eingeloggten | Sichtbarkeit setzen nur in der Oberfläche für die Leitung | bestehend | Entdecken |
| `/hilfe` | alle (frei) | `freieSeiten.ts` | bestehend | Profilmenü „Hilfe & FAQ / Kinderschutz“ + Footer |
| `/einstellungen` | alle eingeloggten | Schalter ohne Wirkung (Testversion) | bestehend | Profilmenü „Einstellungen“ |
| `/mehr` | alle eingeloggten | `mehrNavigation`, `kontoSicht`, `navRolle` | bestehend | entfällt als Ziel, Inhalt wandert in Punkt 4 „Menü“ |
| `/mehr/infos` | Eltern (sonst Leer-Zustand) | Layout `bereichBetreten('familie')` | bestehend | Mein Bereich → Infos |
| `/mehr/pass` | Eltern (sonst Leer-Zustand) | Layout `bereichBetreten('familie')` | bestehend | Mein Bereich → Abenteuer-Pass |
| `/mehr/kinder` | Eltern, GL mit Elternkonto; Jugend/Mitglied als „Meine Daten“ | Layout `bereichBetreten('familie')`, `familie.svelte.ts` | bestehend | Mein Bereich → Meine Kinder / Meine Daten |
| `/mehr/kinder/[kind]` | Eltern des Kindes | `eigenesKind()` | bestehend | Mein Bereich |
| `/mehr/kinder/anmelden` | nur Eltern („Nur für Eltern.“) | Seite | bestehend | Mein Bereich |
| `/mehr/kinder/info/[kind]` | gekoppelte Eltern eines Mitglieds | Seite | bestehend | Mein Bereich |
| `/leitung` | Leitung; **Direktaufruf macht jede eingeloggte Person zur Leitung** (Testverhalten) | Layout: `bereichBetreten('leitung')`, „Kein Zugriff“ ohne Leitungsrolle; Karten per `istVerwaltung`, `istAdmin`, `glRechtFehlt` | bestehend | Punkt 1 „Leitungsraum“ |
| `/leitung/gruppe` | Leitung | `glRechtFehlt('aufnehmen'/'wechsel'/'abzeichen'/'gruppe-bearbeiten'/'herausnehmen')`, `istVerwaltung` | bestehend | Organisation → Gruppen |
| `/leitung/gruppe/[kind]` | Leitung mit Recht am Kind | `darfKindSehen`/`teamDarfKind`, `glRechtFehlt('stammblatt'/'abzeichen'/'anwesenheit')`, `istVerwaltung` | bestehend | Organisation → Gruppen |
| `/leitung/planen` | Leitung | Aktionen prüfen `glRechtFehlt('planen')` | bestehend | Organisation → Planen |
| `/leitung/minis` | **jede Leitung** | nur Layout; Aktionen **ohne Rollenprüfung** | bestehend | Aktivitäten → Minis (Leitungsteil) oder Organisation |
| `/leitung/aktionen` | jede Leitung | nur Layout | bestehend | Aktivitäten → Aktionen (Anmeldeliste, Küche) |
| `/leitung/verwaltung` | Verantwortliche, Admin | Seite: `demo.rolle === 'leitung' && istVerwaltung`, sonst „Nur für Verantwortliche“ | bestehend | Organisation → Verwaltung |
| `/leitung/verwaltung/protokoll` | Verantwortliche; Archiv: Admin | Seite: `istVerwaltung`, `istAdmin` | bestehend | Organisation → Verwaltung → Protokoll |
| — Profil | — | — | **§17** | Profilmenü „Profil“ |
| — Konto & Sicherheit | — | — | **§17** | Profilmenü „Konto & Sicherheit“ (nur Aufbau, audit.md §2.1) |
| — Anleitung | — | — | neu | Profilmenü + Footer |
| — Feedback & Kontakt | — | — | neu | Profilmenü |
| — Impressum, Datenschutz, Nutzungsbedingungen | — | — | neu | Footer; **keine Texte erfinden** (#39) |

**Umleitungen (bleiben erhalten):** `/anmelden` → `/einloggen`; `/leitung/gruppen` → `/leitung/gruppe`; `/leitung/abzeichen` → `/leitung/gruppe#abzeichen`; `/leitung/termine` → `/leitung/planen`; `/leitung/info` → `/leitung/planen#infos`.

---

## 3. Rollen × Bereiche (Kurzfassung)

✓ = darf, ◐ = teilweise bzw. unter Bedingung, — = nein. Gilt für das Demo-Frontend.

| Bereich | Eltern | Jugend 14–17 | Mitglied 18+ | GL | GL + Elternkonto | eingeschr. GL | eingeteilte GL | Verantw. | Admin | Ursprungs-Admin |
|---|---|---|---|---|---|---|---|---|---|---|
| Familienbereich (`/mehr/*`) | ✓ | ◐ eigene Daten | ◐ eigene Daten, Eltern koppeln | — | ✓ im Bereich Familie | — | — | — | — | — |
| Kinder der eigenen Gruppe | — | — | — | ✓ | ✓ | ◐ je `GlRecht` | ◐ nur am Stichtag | ✓ | ✓ | ✓ |
| Termine/Infos planen | — | — | — | ✓ | ✓ | ◐ ohne `planen` | ◐ | ✓ | ✓ | ✓ |
| Minis-Plan ändern | — | — | — | ✓ **ungeprüft** | ✓ **ungeprüft** | ✓ **ungeprüft** | ✓ **ungeprüft** | ✓ | ✓ | ✓ |
| Fundstück austragen, Album-Sichtbarkeit | — (Oberfläche) | — (Oberfläche) | — (Oberfläche) | ✓ **ungeprüft** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Verwaltung, Protokoll | — | — | — | — | — | — | — | ✓ | ✓ | ✓ |
| Papierkorb sehen / wiederherstellen | — | — | — | — | — | — | — | ◐ sehen | ✓ | ✓ |
| Rechte einschränken | — | — | — | — | — | — | — | — | ✓ | ✓ |
| Admin ernennen, Ursprung weitergeben | — | — | — | — | — | — | — | — | — | ✓ |

„**ungeprüft**“ heißt: Die Aktion selbst prüft keine Rolle, nur die Oberfläche blendet aus (§4).

---

## 4. Aktionen und wo sie geprüft werden

Testzahlen per `grep -cE "^\s*(it|test)\("` am 6.11. bestätigt.

| Aktionsgruppe | Datei | Prüfung | Test |
|---|---|---|---|
| Rechte-Funktionen | `lib/verwaltung/rechte.ts` | `istVerwaltung`, `istAdmin`, `hatGlRecht`, `istEingeschraenkt`, `darfKindSehen`, `teamDarfKind`, `istEigenesKind` | `rechte.spec.ts` (22) |
| GL-Aktionen | `lib/demo/zustand.svelte.ts` | `glRechtFehlt()`: planen (terminAnlegen/-Absagen/-Loeschen, infoSenden/-Zurueckziehen), aufnehmen (kindAnlegen, einladungErneuern, gruppenCodeErzeugen, anmeldungBestaetigen/-Ablehnen), wechsel (`wechsel*`), herausnehmen (ausGruppeNehmen, nichtMehrDabei, aufloesungBeantragen), abzeichen (abzeichenVergeben/-Entfernen), anwesenheit (anwesenheitUmschalten) | `zustand.spec.ts` |
| Rechte einschränken | `rechteAktionen.svelte.ts` | nur Admin | `rechteAktionen.spec.ts` |
| Verwaltung | `verwaltungAktionen.svelte.ts` | `darfVerwalten` / `nurAdmin` | `verwaltungAktionen.spec.ts` (104) |
| Admin-Übergabe | `uebergabeAktionen.svelte.ts` | Verantwortliche (zwei verschiedene), Admin, Ursprungs-Admin mit Passwortfeld | `uebergabeAktionen.spec.ts` (49) |
| Protokoll | `protokollAktionen.svelte.ts` | Verwaltung; Archiv: Admin | ja |
| Papier, Einteilung, Hinweise | `papierAktionen`, `einteilungAktionen`, `hinweisAktionen` | Verwaltung | ja |
| Familie | `familie.svelte.ts`, `infoElternAktionen` | `eigenesKind()`, Mitglied koppelt Eltern, `sichtbarkeitSetzen` nur Jugend für sich | ja |
| **Minis (Leitung)** | `zustand.svelte.ts` | **keine:** `dienstEinteilen`, `tauschBestaetigen`, `uebernahmeAblehnen` | nur Verhalten |
| **Minis (alle)** | `zustand.svelte.ts` | **keine Identitätsprüfung:** `tauschAnfragen(…, von)`, `tauschZurueckziehen(…, von)`, `uebernehmen(id, wer)`, `dienstZusagen(schluessel)` nehmen die Person als Parameter. `tauschZurueckziehen` löscht damit auch fremde Anfragen. Ebenso die exportierten Umkehr-Funktionen `zusageZuruecknehmen`, `uebernahmeZurueckziehen` | nur Verhalten |
| **Fundbüro** | `zustand.svelte.ts` | **keine:** `fundAustragen` (Leitung); `fundMelden`/`fundMeldungZurueckziehen` ohne Rollenprüfung | nur Verhalten |
| **Galerie** | `zustand.svelte.ts` | **keine:** `albumSichtbarkeit` | nur Verhalten |

Navigation: `lib/navigation.ts`, Test `navigation.spec.ts` (14), Regel „nie ein Menüpunkt pro Termin“.
