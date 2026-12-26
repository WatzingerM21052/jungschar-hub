# 0019: Elternbriefe, Infos und Elternabende

Stand: 26.12.2026. Baut auf 0011 (Rechte je Kind) und 0015 (gleiche App) auf.

## Entscheidung

- **Entwürfe sind Inhalte, Verschicktes ist Post.** Entwürfe und die Planung der Elternabende liegen bei den Inhalten und gehören Admin und Verantwortlichen. Beim Verschicken entsteht ein eigener Eintrag (`post`), und der Entwurf verschwindet. Ein Brief hat nie zwei Besitzer.
- **Verschickt heißt unveränderlich.** Die Daten der Aktion oder des Elternabends gehen eingefroren mit, und zwar nur, was der Brief wirklich zeigt (Positivliste in `lib/elternbriefe/einfrieren.ts`). Notizen und Kennungen von Personen bleiben bei der Leitung.
- **Der Server bestimmt, wer etwas bekommt.** Post geht immer an ganze Gruppen, nie an einzelne Kinder. Elternbriefe bekommen die Eltern der aktiven Kinder, Infos auch Mitglieder mit eigenem Konto. Ist ein Mitglied volljährig und hat ein eigenes Konto, bekommen die Eltern nichts mehr.
- **Kinder ohne Elternkonto stehen eigens da.** Vor dem Verschicken als Zahl, danach mit Namen, damit niemand übersehen wird und der Brief auf Papier mitgeht.
- **Infos schickt, wer die Gruppe leitet** (starke Sitzung), auch von der Gruppenseite. Briefe schreiben Admin und Verantwortliche.
- **Zweimal schicken geht nicht.** Die Kennung entsteht mit der Eingabe und bleibt bis zum Erfolg gleich. Kommt derselbe Inhalt noch einmal an, passiert nichts, ein anderer Inhalt wird abgelehnt. Der Text bleibt im Formular, bis der Server ihn hat.
- **Gelesen zählt je Konto** und nur über den Knopf. Listen bekommen Zahlen, Namen kommen erst beim Aufklappen.
- **Zusagen zum Elternabend** gelten je Konto bis zum Tag des Abends und nur mit gültiger Einladung. Wird sie zurückgezogen und neu verschickt, etwa mit anderem Termin, beginnen die Antworten von vorn. Die Leitung trägt Antworten vom Papier ein.
- **„Nicht erreichbar“ ist nicht „nichts Neues“.** Die App sagt es, wenn sie die Post nicht laden konnte.

## Folgen

- Testversion und echte Konten verwenden dieselben Seiten. Woher die Daten kommen, regelt `lib/post/`.
- Foto-Vorlage und Foto-Baustein fehlen in echten Konten, bis der Server die Foto-Zustimmung speichert.
- Die App verschickt noch keine E-Mails oder Mitteilungen aufs Handy und verspricht darum auch keine.
- Familien sehen den Elternabend im Brief, im Kalender erst, wenn Familien den Kalender bekommen.
- Ist einer Gruppe keine Leitung zugeordnet, unterschreibt, wer den Brief schreibt.
- Offen für die Pfarre: wie lange Post, Lesestand und Zusagen aufbewahrt werden.
