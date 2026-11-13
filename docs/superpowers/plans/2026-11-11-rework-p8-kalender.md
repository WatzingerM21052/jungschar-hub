# Rework P8 – Kalender: Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> Umgesetzt in einer Sitzung von Fable (Fortsetzung des Fable-Auftrags), in einem eigenen Arbeitsbaum.

**Goal:** Kompakte Terminzeilen, klare Tagesüberschriften und eine Monatsansicht, die im aktuellen Monat mit heute beginnt.

**Architecture:** Reine Helfer in `lib/kalender.ts` (`tagName`, `monatVon`, `punkteFuer`). `TerminZeile.svelte` bekommt den kompakten Aufbau und bleibt die eine Zeile für alle Seiten. `routes/kalender/+page.svelte` nutzt die Helfer.

**Tech Stack:** SvelteKit 3, Svelte 5 (Runen), TypeScript, vitest (Node und Browser), Playwright.

**Spezifikation (verbindlich):** `docs/superpowers/specs/2026-11-11-rework-p8-kalender-design.md`

## Global Constraints

- Klassen `li.zeile`, `gruppe-<id>`, `.marke`, `.tage` bleiben (E2E `doppelrolle.e2e.ts`, `leitung.e2e.ts`, Komponententest `gruppenfarbe.svelte.spec.ts`).
- Texte: „Heute“, „Morgen“, Knopf „Heute“ (`aria-label="Zum heutigen Tag"`), „Abgesagt“, „Tippe auf einen Tag, um seine Termine zu sehen.“
- Klickziele 44 px, kein `transform` bei Hover/Active, Icons nur aus `lib/icons.ts`.
- Stichtag über `demoStichtag(tagSchluessel(new Date()))`; Tests dürfen keinen festen Monat annehmen (13.10. bis 12.12.).
- `routes/leitung/+page.svelte` und `lib/components/leitung/*` nicht anfassen.
- Nur explizite Pfade stagen, vor dem Push `git show --stat`.

## Schnittstellen

```ts
// lib/kalender.ts
/** 'Heute', 'Morgen' oder '' für einen Tag (ISO) relativ zu heute (ISO). */
function tagName(tag: string, heute: string): '' | 'Heute' | 'Morgen';
/** Jahr und Monat (0–11) eines ISO-Tags. */
function monatVon(tag: string): { jahr: number; monat: number };
/** Für die Punkte im Monatsraster: die ersten `max` Termine und wie viele darüber hinaus. */
function punkteFuer<T>(termine: readonly T[], max?: number): { sichtbar: T[]; mehr: number };
```

## Tasks

### Task 1: Helfer

- [ ] Tests in `lib/kalender.spec.ts`: `tagName('2026-11-11','2026-11-11')` = „Heute“, Folgetag „Morgen“, über Monats- und Jahresende (30.11. → 1.12., 31.12. → 1.1.), gestern und übermorgen leer; `monatVon('2026-12-05')` = `{ jahr: 2026, monat: 11 }`; `punkteFuer` mit 3, 4 und 6 Einträgen.
- [ ] Umsetzen, `npx vitest --run --project server src/lib/kalender.spec.ts`.

### Task 2: Terminzeile kompakt

- [ ] Komponententest `lib/components/termin-zeile.svelte.spec.ts`: Marke „Lena, Jonas · Gruppe Füchse“ steht in der Zeile; abgesagter Termin zeigt „Abgesagt“ im selben Block wie der Titel und ist durchgestrichen; ohne Ort und Hinweis gibt es kein Element `.ort`; Aktions-Termin verlinkt; bei 390 px ist eine einfache Zeile höchstens 72 px hoch.
- [ ] `TerminZeile.svelte` nach Spez. §3.
- [ ] `gruppenfarbe.svelte.spec.ts` bleibt grün.

### Task 3: Kalenderseite

- [ ] Komponententest `routes/kalender/kalender.svelte.spec.ts`: Liste beginnt mit „Heute“ oder dem ersten kommenden Tag; Monatsansicht zeigt den Monat des Stichtags, heute ist gewählt (`aria-selected`), kein Knopf „Heute“; nach „Nächster Monat“ gibt es „Heute“ und der Klick führt zurück; ein Tag mit sechs Terminen zeigt vier Punkte und „+2“.
- [ ] Seite nach Spez. §4.
- [ ] E2E `bereiche.e2e.ts` (Kalendertest) ohne festen Oktober.

### Task 4: Sichtung, Doku, PR

- [ ] Build, Vorschau, 390 px und 1440 px mit Playwright, PC zusätzlich in Brave.
- [ ] `docs/STAND.md` §0, `fable-review.md` (B6 erledigt).
- [ ] PR, CI, Squash-Merge.

## Zustandsketten (für das Review)

| Nr. | Ausgang | Aktion | Erwartung |
|---|---|---|---|
| 1 | Liste, Eltern | Seite lädt | Tagesgruppen ab heute, erste Überschrift mit „Heute“ nur, wenn heute etwas ist |
| 2 | Liste | Kind wählen | nur Termine des Kinds, Marke nennt Kind und Gruppe |
| 3 | Liste | „Monat“ | aktueller Monat, heute gewählt, Termine von heute bzw. Leerzustand |
| 4 | Monat | „Nächster Monat“ | kein Tag gewählt, Tipp-Text, Knopf „Heute“ |
| 5 | 4 | „Heute“ | aktueller Monat, heute gewählt, Knopf weg |
| 6 | Leitung sagt Termin ab | Kalender der Familie | Zeile durchgestrichen, „Abgesagt“ neben dem Titel |
| 7 | Leitung, Filter „Minis“ | Liste | nur Minis-Zeilen (`.gruppe-minis`) |
