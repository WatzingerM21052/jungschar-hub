# 0004 – Anmeldung und Umgang mit externen Diensten

- **Status:** angenommen
- **Datum:** 2026-10-30
- **Entschieden von:** Projektinitiator
- **Bezug:** Konzept Kap. 6.9, 11.2, 11.3; Prüfliste A1–A3; Backend #38

## Kontext

Das Konzept v2 sah Passkeys als bevorzugten Login vor, mit E-Mail-Magic-Link und optionalem Passwort. Im Gespräch zur Admin-Übergabe (Paket 7b) zeigte sich: Nur auf Passkeys zu setzen ist im Alltag unpraktisch. Wenn ein Passkey einmal nicht geht (neues Handy, anderes Gerät), braucht es einen verlässlichen zweiten Weg. Außerdem kam die Frage auf, ob man sich mit Google oder GitHub anmelden kann und wie viel diese Dienste dabei erfahren.

## Entscheidung

**Registrierung und Anmeldung:**
- Man registriert sich über eine Einladung (Link, QR-Code) oder einen Gruppen-Code mit **E-Mail und Passwort. Das Passwort ist Pflicht**, damit es immer einen Rückfallweg gibt.
- Nach der Registrierung empfiehlt die App, **zusätzlich einen Passkey** anzulegen. Danach kann man sich mit Passkey oder Passwort anmelden.
- **Leitung** (GL, Verantwortliche, Admin; sie sehen Gesundheits- und Notfalldaten): Passwort **und 2FA verpflichtend** (z. B. Code-App), Passkey zusätzlich empfohlen.
- **Passwort eingeben** vor heiklen Aktionen (Massen-Löschung, Ursprungs-Rolle weitergeben, jemanden zum Admin machen bzw. einer Übergabe sofort zustimmen, Vault-Zugriff). Im Dialog steht dafür einfach ein Passwortfeld (Entscheidung 30.10., Paket 7c).
- **Google, GitHub und ähnliche Konten** lassen sich erst **nach** der Anmeldung im eigenen Konto verknüpfen, als schnellerer Weg zum Anmelden. Eine Registrierung nur über Google/GitHub gibt es nicht. Die Verknüpfung lässt sich jederzeit lösen.
- Bei einer Verknüpfung fordert die App nur das Nötigste an (OpenID-Connect-Bereich `openid`, ohne Profil, Foto oder Kontakte) und speichert nur die Kennung des Anbieters für die Zuordnung. Für Leitungskonten ersetzt die Verknüpfung den zweiten Faktor nicht.

**Externe Dienste und Inhalte in der ganzen App:**
- Fremdinhalte, Schriften, Assets, Karten, Standort usw. **dürfen verwendet werden**, wo sie gebraucht werden oder am besten passen.
- Dabei gilt immer: **so wenig Daten wie möglich an Externe.** Was sich vermeiden oder verringern lässt, wird vermieden: z. B. selbst hosten, wenn es gleich gut geht, erst nach Klick laden, keine Namen oder Kennungen mitschicken, keine Tracker.
- Jeder externe Dienst, der personenbezogene Daten (auch die IP-Adresse) erhält, kommt mit Zweck und Datenumfang in die Prüfliste (A3).

## Begründung und Alternativen

- **Nur Passkeys:** am sichersten gegen Phishing, aber ohne Rückfallweg unpraktisch, gerade für Eltern mit wenig Technik-Erfahrung. Verworfen.
- **Magic Link statt Passwort:** bequem, hängt aber an der Erreichbarkeit des Postfachs bei jeder Anmeldung. Bleibt als Weg für „Passwort vergessen“.
- **Passwort Pflicht + Passkey empfohlen:** immer ein bekannter Weg, Passkey als schnelle und sichere Abkürzung. Gewählt.
- **Google/GitHub als Registrierung:** bequem, aber der Anbieter erfährt bei jeder Anmeldung, dass jemand den Jungschar-Hub der Pfarre nutzt. Als freiwillige Verknüpfung nach der Registrierung bleibt es eine bewusste Wahl der Person.
- **Externe Dienste komplett verbieten** (Konzept v2, Kap. 11.2): zu streng, wenn ein Dienst klar die beste Lösung ist. Ersetzt durch den Grundsatz „so wenig Daten wie möglich“.

## Folgen

- Konzept v2 Kap. 11.2 und 11.3 sind angepasst (Version 2.2).
- Prüfliste: neu A1 (Anmeldung), A2 (verknüpfte Konten), A3 (externe Dienste); L5 verweist darauf.
- Backend #38: Passwort-Hash (Argon2id), 2FA (TOTP), WebAuthn für Passkeys, OIDC-Verknüpfung mit minimalem Bereich, Rate-Limits und Sperre gegen Durchprobieren.
- Externe Dienste mit Datenübertragung können einen Hinweis bzw. eine Einwilligung (Cookie-/Consent-Frage, § 165 TKG 2021) nötig machen. Das wird je Dienst entschieden.
