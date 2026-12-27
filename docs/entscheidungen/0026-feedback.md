# 0026: Feedback & Kontakt für echte Konten

Stand: 27.12.2026. Ergänzt 0015 (dieselbe App) und 0021 (Verwaltung).

## Entscheidung

- **Schreiben darf jedes Konto, lesen nur Admin und Verantwortliche** in einer starken Sitzung. Gruppenleitungen sehen nichts davon: Es kann auch um sie gehen.
- **Gelesen wird in der Verwaltung** unter „Rückmeldungen“. Offenes steht außerdem unter „Bitte erledigen“ und in der Glocke, damit es niemand übersieht.
- **Geantwortet wird per E-Mail**, über das eigene E-Mail-Programm. Ein Chat in der App wäre viel Aufwand für wenige Nachrichten. Darum stehen Name und E-Mail-Adresse des Kontos dabei.
- **Keine Kennungen von Kindern:** Bei Fehlern geht auf Wunsch nur das Muster der Seite mit, zum Beispiel `/leitung/gruppe/[kind]`, dazu eine grobe Gerätebezeichnung.
- **Offenes verschwindet nie von selbst.** Erledigtes löscht der Server nach einem Jahr, mit dem Konto verschwinden auch seine Nachrichten.
- Höchstens 20 Nachrichten je Konto und Tag. Klappt das Senden nicht, bleibt der Text im Fenster, ein zweiter Versuch kommt nicht doppelt an.

## Folgen

- Neue Tabelle `rueckmeldungen` (Migration 0020).
- Wer kein Konto hat, erreicht das Team darüber nicht. Dafür steht der Kontakt im Impressum.
