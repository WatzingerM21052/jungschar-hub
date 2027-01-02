-- E-Mails (Entscheidung 0057). Einen Passwort-Link bekommt nur eine Adresse, die jemand eingeloggt bestätigt hat.
ALTER TABLE zugaenge ADD COLUMN email_bestaetigt INTEGER;

-- Offener Code je Konto, nur als Prüfwert.
CREATE TABLE mail_codes (
	zugang TEXT PRIMARY KEY REFERENCES zugaenge (id) ON DELETE CASCADE,
	pruefwert TEXT NOT NULL,
	bis INTEGER NOT NULL,
	versuche INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;

-- Wie viele E-Mails heute, damit das Postfach nie an seine Grenze kommt.
CREATE TABLE mail_tage (
	tag TEXT PRIMARY KEY,
	anzahl INTEGER NOT NULL
) WITHOUT ROWID;

-- Seit wann der Versand nicht klappt, für den Hinweis an den Admin.
CREATE TABLE mail_stand (
	einzig INTEGER PRIMARY KEY CHECK (einzig = 1),
	fehler_seit INTEGER
);
