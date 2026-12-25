# 0012 – Bestätigen mit Passkey und Passwort vergessen

- **Status:** angenommen
- **Datum:** 2026-12-24
- **Entschieden von:** Projektleitung, Umsetzung im Projekt
- **Bezug:** Entscheidungen [0007](0007-einloggen.md), [0008](0008-zweiter-faktor.md), [0009](0009-passkeys.md) und [0010](0010-einladungen-und-rollen.md)

## Kontext

Vor heiklen Aktionen fragt die App noch einmal, ob man es wirklich ist. Passwort und Code jedes Mal einzutippen ist mühsam. Außerdem half bei einem vergessenen Passwort bisher nur der Test-Code, und E-Mails kann die App noch nicht verschicken.

## Entscheidung

- **Bestätigen mit Passkey oder mit Passwort und Code.** Das gilt für neues Passwort, Passkeys, zweiten Faktor, Konto löschen und Passwort-Link. Eine offene Sitzung allein reicht nie: Das Gerät prüft die Person jedes Mal neu.
- **Jede Bestätigung gilt einmal, fünf Minuten und nur für eine Aktion.** Welche das ist, legt der Endpunkt am Server fest. Ein abgelehnter Passkey fällt nie auf das Passwort zurück.
- **Wer sich mit Passkey bestätigt, hat danach eine starke Sitzung,** wie beim Einloggen damit.
- **Passwort vergessen, Passkey da:** Eingeloggt vergibt man selbst ein neues.
- **Passwort vergessen, kein Passkey:** Der Admin erstellt einen Link. Er gilt einmal und 24 Stunden, ein neuer ersetzt den alten. Die Person setzt das Passwort selbst, der Admin erfährt es nie. Für sich selbst kann der Admin keinen erstellen.
- **Der Link loggt nicht ein.** Der zweite Faktor bleibt nötig. Alle Sitzungen des Kontos enden, Wartezeiten nach Fehlversuchen sind aufgehoben.
- **Protokoll:** Erstellen und Verwenden eines Links stehen mit Zeit und Admin in `konto_protokoll`. Nach einem Jahr löscht sie der nächste Link. Eine Seite zum Ansehen gibt es noch nicht.

## Folgen

- Ein Admin könnte einen Link selbst verwenden. Bei Konten ohne zweiten Faktor käme er damit hinein. Die Person merkt es am geänderten Passwort, und es steht in der Datenbank. Ganz verhindern lässt es sich ohne E-Mail nicht.
- Hat jemand Passwort und zweiten Faktor verloren und keinen Passkey, braucht es ein neues Konto.
- Es sollte immer zwei Admins geben, sonst hilft dem einzigen niemand.
- Der Test-Code wurde für vergessene Passwörter nicht mehr gebraucht und ist seit [0013](0013-kein-test-code.md) weg.
