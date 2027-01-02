# 0057: E-Mails

Datum: 2.1.2027

## Entscheidung

- **Nur, was wirklich nötig ist:** Link für ein neues Passwort, Einladung an eine Person, Code zum Bestätigen der Adresse und wichtige Hinweise (Passwort geändert, Admin-Übergabe). Infos, Briefe und Termine kommen nie per E-Mail.
- **Über ein normales Mailkonto** der Jungschar bei Gmail, mit einem App-Passwort, das man jederzeit sperren kann. Eine eigene Domain kostet Geld und ist dafür nicht nötig. Kommt einmal eine, ändert sich nur der Absender.
- **Passwort vergessen geht nur mit bestätigter Adresse.** Wer sich beim Anlegen vertippt hat, hätte sonst ein Konto, das sich über ein fremdes Postfach öffnen lässt. Bestätigt wird mit einem Code, den man eingeloggt eintippt. Ohne Bestätigung hilft wie bisher der Admin mit einem Link.
- **Die Antwort ist immer gleich,** egal ob es das Konto gibt. Gesucht wird erst danach.
- **Gestaltet, aber ohne Nachladen:** Alle E-Mails haben dieselbe Vorlage (`mailVorlage.ts`) mit Logo, Knopf und Hinweis, falls man es nicht selbst war, dazu eine reine Textfassung. Das Logo hängt an der E-Mail. So gibt es keine Nachverfolgung. Namen von Kindern stehen nie darin.
- **Code mit einem Tipp:** Der Knopf öffnet die App mit eingetragenem Code. Bestätigen muss man selbst. Einen Kopierknopf lassen Mailprogramme nicht zu.

## Folgen

- Ein neues Passwort loggt nicht ein. Leitungsrechte gibt es weiterhin nur mit Passkey oder zweitem Faktor.
- Je Konto höchstens vier Passwort-Links am Stück, insgesamt 300 E-Mails am Tag.
- Geht der Versand nicht, zeigt die Verwaltung dem Admin einen Hinweis. Alles andere läuft weiter.
- Ohne `MAIL_KONTO` und `MAIL_PASSWORT` ist alles ausgeblendet (`npx wrangler secret put …`).
- Google erfährt Empfänger und Inhalt. Die Adresse einer eingeladenen Person speichert die App nicht, im Ordner „Gesendet“ des Mailkontos steht sie schon.
