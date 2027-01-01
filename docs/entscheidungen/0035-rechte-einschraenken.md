# 0035: Rechte einer Gruppenleitung einschränken

Stand: 1.1.2027.

Der Admin kann einer Gruppenleitung im echten Konto einzelne Rechte wegnehmen und zurückgeben, wie schon in der Testversion (V21). Ohne Eintrag ist alles erlaubt, **Ansehen bleibt immer erlaubt**, auch die Notfallkarte.

## Was sich wegnehmen lässt

| Recht                   | Sperrt am Server                                                      |
| ----------------------- | --------------------------------------------------------------------- |
| Kinder aufnehmen        | Kinder anlegen, Familien einladen, Gruppen-Code, Anfragen beantworten |
| Kinder bearbeiten       | Namen ändern, Foto-Zustimmung vom Zettel                              |
| Abzeichen               | vergeben und abnehmen                                                 |
| Anwesenheit             | eintragen und leeren                                                  |
| In andere Gruppen geben | Kinder in eine weitere eigene Gruppe geben                            |
| Herausnehmen            | aus der Gruppe nehmen, „nicht mehr dabei“                             |
| Gruppe bearbeiten       | Name, Symbol und Alter                                                |
| Infos                   | schicken und zurückziehen                                             |

Alles andere bleibt frei, zum Beispiel ein Kind von einer Aktion abmelden oder eine Antwort zum Elternabend vom Papier eintragen.

## Regeln

- Nur ein Admin ändert das, mit eigener Bestätigung ([0012](0012-bestaetigen-und-passwort-vergessen.md)) und Eintrag im Protokoll. Verantwortliche sehen, was fehlt.
- Es gilt für das ganze Konto, nicht je Gruppe, und nur für reine Gruppenleitungen. Admin und Verantwortliche haben immer alle Rechte.
- Wer Verantwortliche*r wird, fängt mit allen Rechten an. Verliert jemand nur die Gruppe und bekommt später wieder eine, gilt die Einschränkung weiter: Sonst könnten Verantwortliche sie über diesen Umweg aufheben.
- Fehlt „Kinder aufnehmen“, gelten offene Einladungen und Gruppen-Codes dieser Person nicht mehr. Der Dialog sagt das vorher.

## Technik

- Tabelle `entzogene_rechte` (Konto, Recht). Der Baustein `darfNoch` in `kindrechte.ts` steht im SQL jeder betroffenen Änderung, nie in einer Abfrage zum Ansehen. Bei Einladungen prüft es die Anfrage selbst.
- Die Liste der Rechte steht einmal in `lib/verwaltung/modell.ts`, Server und App verwenden dieselbe. Die Texte fürs echte Konto stehen in `lib/echt/rechte.ts`.
- Die App blendet gesperrte Knöpfe aus. Ist die Seite noch offen, wenn ein Recht wegfällt, lehnt der Server ab, und die App lädt den neuen Stand.
