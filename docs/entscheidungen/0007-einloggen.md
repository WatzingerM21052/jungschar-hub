# 0007 – Einloggen mit E-Mail und Passwort

- **Status:** angenommen
- **Datum:** 2026-12-23
- **Entschieden von:** Projektleitung (Umfang, kein bezahlter Tarif), Umsetzung im Projekt
- **Bezug:** Entscheidungen [0004](0004-anmeldung-und-externe-dienste.md), [0005](0005-testraum-am-server.md) und [0006](0006-app-und-api-gemeinsam.md), [backend.md](../backend.md)

## Kontext

Passwörter brauchen eine absichtlich langsame Prüfung (Argon2id). Der Gratis-Tarif von Cloudflare erlaubt dafür nur 10 ms Rechenzeit je Anfrage. Ein schwächeres Verfahren kommt nicht in Frage.

## Entscheidung

**Passwort**

- **Argon2id rechnet am Gerät** (`hash-wasm`, 64 MiB, 3 Runden, in einem eigenen Worker). Der Server bekommt nie das Passwort, sondern einen Schlüssel mit 32 Bytes, und speichert davon nur einen **HMAC mit einem Geheimnis** (`PFEFFER`), das nicht in der Datenbank steht. Eine gestohlene Datenbank allein lässt sich so nicht durchprobieren.
- Die Schreibweise ist festgelegt und darf sich **nie ändern**: Passwort in NFKC, sonst unverändert; E-Mail in NFKC, ohne Leerzeichen am Rand, klein.
- Einstellungen und Fassung des Geheimnisses stehen bei jedem Zugang und lassen sich später erhöhen.
- Die Mindestlänge (12 Zeichen) kann nur die App prüfen, weil der Server das Passwort nicht kennt.

**Sitzung**

- Zufälliger Schlüssel im Cookie `__Host-sitzung` (`HttpOnly`, `Secure`, `SameSite=Strict`). In der Datenbank liegt nur seine Prüfsumme.
- Endet nach 14 Tagen ohne Verwendung, spätestens nach 90 Tagen. Ausloggen geht auch für alle Geräte oder einzeln unter „Konto & Sicherheit“. Für diese Liste merkt sich der Server nur eine grobe Bezeichnung wie „Firefox auf Windows“.
- **Passwort ändern** braucht das alte Passwort und, wenn eingeschaltet, den zweiten Faktor. Danach sind alle anderen Geräte ausgeloggt.
- Alles, was etwas ändert, braucht die eigene Adresse als `Origin`.

**Bremse gegen Durchprobieren**

- **Nie eine dauerhafte Sperre**, nur Wartezeiten, die von selbst ablaufen. Gezählt wird vor der Prüfung in einem Schritt der Datenbank.
- Je Konto und Anschluss: 5 Versuche, dann 30 Sekunden bis höchstens 15 Minuten. Je Anschluss: 40 Versuche.
- Je Konto von überall: erst ab 60 Versuchen und höchstens 8 Sekunden. Sonst könnte jeder, der die E-Mail kennt, die richtige Person aussperren.
- IP-Adressen stehen nur als HMAC in der Datenbank und werden nach einem Tag ohne Versuch beim nächsten Einloggen gelöscht.
- Unbekannte E-Mail und falsches Passwort bekommen dieselbe Antwort, auch beim Salz.

**Testkonto**

- Der Test-Code, der das Testkonto anlegte, ist seit [0013](0013-kein-test-code.md) weg. Bei vergessenem Passwort helfen seit [0012](0012-bestaetigen-und-passwort-vergessen.md) Passkey oder ein Link vom Admin.
- Wer kein Konto hat, probiert die Testversion weiter ohne Server aus. Beim echten Start werden die Ansichten zu Testkonten mit eigenem Login.

## Folgen

- **`PFEFFER` muss gesichert werden** (Passwortmanager der Projektleitung). Geht es verloren, gilt kein Passwort mehr. Wrangler zeigt es nie wieder an.
- Google und GitHub werden später am Zugang verknüpft (0004). Der Rückweg von dort kommt von einer fremden Adresse und braucht ein eigenes, kurzlebiges Cookie mit `SameSite=Lax`.
- Die strenge Content-Security-Policy braucht `'wasm-unsafe-eval'` für Argon2id.
- Als Nächstes: zweiter Faktor für die Leitung, Einladungen, Rechte je Bereich.
