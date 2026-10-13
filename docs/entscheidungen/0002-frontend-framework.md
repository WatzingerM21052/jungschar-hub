# 0002 – Frontend: SvelteKit (statisch), Backend: Hono

- **Status:** angenommen
- **Datum:** 2026-10-13
- **Entschieden von:** Projektinitiator
- **Bezug:** Konzept Kap. 11, Entscheidung 0001

## Kontext

Die App muss am Handy schnell laden (Eltern unterwegs, schlechtes Netz am Lager) und offline funktionieren. Am PC soll sie aber genauso vollwertig sein: eigenes Layout, aufwendiges Design, keine eingeschränkten Funktionen. Das Hosting auf GitHub Pages erfordert eine statische App.

## Entscheidung

- **Frontend:** SvelteKit + TypeScript mit `adapter-static` (Single-Page-App, Fallback `404.html`), Basispfad `/jungschar-hub` auf GitHub Pages.
- **Backend:** Hono + TypeScript auf Cloudflare Workers (portabel, siehe 0001).
- **Monorepo:** npm-Workspaces `apps/web` und `apps/api`.
- **Tests:** Vitest (Unit), Playwright mit zwei Projekten **„handy“** (Pixel 7) und **„pc“** (1440×900). Jeder E2E-Test läuft in beiden Formaten.

## Begründung und Alternativen

- **Blazor WebAssembly** (wie Lumina): bekannt, lädt aber zuerst mehrere MB Laufzeit. Das ist am Handy deutlich langsamer.
- **Vue/Nuxt:** gleichwertig. SvelteKit ist kleiner und hat Übergänge und Animationen eingebaut.
- Das Framework schränkt weder Design noch Funktionen ein: Layout und Optik entstehen durch das eigene Design-System, Browser-Funktionen (Offline, Kamera, Push, Drag & Drop) sind frameworkunabhängig.

## Folgen

- **Responsives Konzept mit zwei Layouts:** Handy (Navigationsleiste unten, Karten) und PC (Seitenleiste, mehrspaltig, Tastenkürzel). Kein „gestrecktes Handy-Layout“ am PC.
- Deployment auf Pages nur nach grüner CI (`deploy-pages.yml` ruft `ci.yml` auf).
- Hinweis Windows/Git Bash: Beim lokalen Build mit Basispfad `MSYS_NO_PATHCONV=1` setzen, sonst wird `/jungschar-hub` in einen Windows-Pfad umgewandelt.
