# 0032: Lange Formulare in Teilen

Stand: 30.12.2026.

## Welche

Aktion, Rezept, Spiel, Gruppenstunde und Spielgeschichte. Kurze Formulare bleiben auf einer Seite, sensible wie die Notfallkarte ebenso.

## Bedienung

- **Neu anlegen:** ein Teil nach dem anderen. „Weiter“ prüft nur den offenen Teil. Zum Schluss kommt eine Vorschau mit derselben Karte wie in der Liste.
- **Bearbeiten:** Alle Teile sind frei wählbar, „Speichern“ geht immer und springt zum ersten Teil mit einem Fehler. Bevor Änderungen verloren gehen, kommt eine Rückfrage.
- Am PC stehen die Teile links mit einer Kurzinfo, am Handy oben als Zeile zum Aufklappen.
- Eine Aktion lässt sich aus einer früheren übernehmen, nur die Termine wählt man neu.
- Beim Rezept heißt „nichts angehakt“ bei den Allergenen immer „keine Angaben“, nie „keine“.

## Angefangenes am Gerät

- Nur beim Neuanlegen, je Konto und Formular eines, höchstens 14 Tage. Beim Anlegen und beim Ausloggen ist es weg.
- Es liegt im `localStorage`, der Server erfährt nichts davon. Eigene Bilder sind nur als Kennung dabei.
- **Nie für Angaben zu Kindern oder Familien.** Ein neues Formular kommt nur nach dieser Prüfung in die Liste `Formular` in `lib/angefangen.ts`.

## Technik

Alle Teile bleiben eingebaut und sind nur versteckt, damit nichts verloren geht. Bausteine: `TeileDialog`, `Teil`, `SchrittLeiste`, `Vorschau` in `lib/components/formular/`, der Ablauf steht in `lib/schritte.svelte.ts`.
