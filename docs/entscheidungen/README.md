# Entscheidungslog

Hier werden Entscheidungen festgehalten, damit später nachvollziehbar ist, **warum** etwas so gebaut wurde. Bei Datenschutzfragen dient das auch als Teil der Rechenschaftspflicht (Art. 5 Abs. 2 DSGVO).

## Offene Entscheidungen

Stand: Konzept v2, Kap. 14. Jede Entscheidung hat ein Issue mit dem Label `entscheidung`.

| #   | Frage                                                                           | Wer entscheidet              | Issue            |
| --- | ------------------------------------------------------------------------------- | ---------------------------- | ---------------- |
| E1  | ~~Welches Hofkirchen?~~ → Hofkirchen an der Trattnach                           | Projektleitung               | #3 (geschlossen) |
| E2  | Ist die Pfarrleitung als Verantwortlicher mit an Bord?                          | Pfarre                       | #4               |
| E3  | Nutzt die Pfarre die Mini-App der KJSÖ bereits?                                 | Mini-Verantwortliche         | #5               |
| E4  | Rechtsgrundlage für die Gruppenzugehörigkeit (Art. 9 Abs. 2 lit. a oder lit. d) | Datenschutzreferent          | #6               |
| E5  | ~~Hosting-Anbieter und Tech-Stack~~ → [0001](0001-hosting.md)                   | Betreiber + Pfarre           | #7               |
| E6  | Wer ist Pfarr-Admin, wer Datenschutzzuständige*r?                               | Pfarre                       | #8               |
| E7  | Speicherfristen für Lager-Protokoll und Einwilligungsnachweise                  | Datenschutzreferent          | #9               |
| E8  | Projektname und Nutzung der Jungschar-Marke                                     | KJS OÖ                       | #10              |
| E9  | Interesse der KJS OÖ, passender DiLK für eine Vorstellung                       | KJS OÖ                       | #11              |
| E10 | Haftpflicht-Deckung für den ehrenamtlichen Betrieb                              | Kirchenversicherung / Pfarre | #12              |
| E11 | Foto-Einwilligung 14–17: nur Jugendliche*r oder zusätzlich Elternteil?          | Datenschutzreferent          | #13              |

## Getroffene Entscheidungen

Für jede getroffene Entscheidung eine eigene Datei anlegen: `NNNN-kurztitel.md` (z. B. `0001-hosting-in-der-eu.md`), nach dieser Vorlage:

```markdown
# NNNN – Titel

- **Status:** vorgeschlagen | angenommen | ersetzt durch NNNN
- **Datum:** JJJJ-MM-TT
- **Entschieden von:** (Rolle, nicht zwingend Name)
- **Bezug:** Issue #, Konzept Kap. X, offene Entscheidung E#

## Kontext

Was ist die Frage, welche Rahmenbedingungen gelten?

## Entscheidung

Was wurde entschieden?

## Begründung und Alternativen

Welche Optionen gab es, warum diese?

## Folgen

Was ändert sich (Konzept, Code, Formulare, DSFA)?
```

| Nr.                                                | Titel                                                                                                              | Status                                          |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| [0001](0001-hosting.md)                            | Hosting: GitHub Pages + Cloudflare (EU-Jurisdiktion)                                                               | angenommen, App-Auslieferung durch 0006 ersetzt |
| [0002](0002-frontend-framework.md)                 | Frontend SvelteKit (statisch), Backend Hono                                                                        | angenommen                                      |
| [0003](0003-design-wald.md)                        | Design „Wald“ als Standard, weitere Themes später                                                                  | angenommen                                      |
| [0004](0004-anmeldung-und-externe-dienste.md)      | Anmeldung (Passwort Pflicht, Passkey empfohlen, 2FA für die Leitung) und externe Dienste mit möglichst wenig Daten | angenommen                                      |
| [0005](0005-testraum-am-server.md)                 | Testraum am Server vor der Kontoverwaltung                                                                         | angenommen                                      |
| [0006](0006-app-und-api-gemeinsam.md)              | App und API unter einer Adresse bei Cloudflare                                                                     | angenommen                                      |
| [0007](0007-einloggen.md)                          | Einloggen: Argon2id am Gerät, sichere Sitzung, nur vorübergehende Wartezeiten                                      | angenommen                                      |
| [0008](0008-zweiter-faktor.md)                     | Zweiter Faktor: Code-App und Notfallcodes                                                                          | angenommen                                      |
| [0009](0009-passkeys.md)                           | Passkeys                                                                                                           | angenommen                                      |
| [0010](0010-einladungen-und-rollen.md)             | Einladungen und Rollen                                                                                             | angenommen                                      |
| [0011](0011-rechte-gruppen-und-kinder.md)          | Rechte am Server: Gruppen und Kinder                                                                               | angenommen                                      |
| [0012](0012-bestaetigen-und-passwort-vergessen.md) | Bestätigen mit Passkey und Passwort vergessen                                                                      | angenommen                                      |
| [0013](0013-kein-test-code.md)                     | Kein Test-Code mehr                                                                                                | angenommen                                      |
| [0014](0014-test-und-betrieb-getrennt.md)          | Testdaten und echter Betrieb sind getrennte Räume                                                                  | angenommen                                      |
| [0015](0015-echtes-konto-gleiche-app.md)           | Das echte Konto ist dieselbe App                                                                                   | angenommen                                      |
| [0016](0016-anmeldungen.md)                        | Anmeldungen zu Aktionen                                                                                            | angenommen                                      |
| [0017](0017-kuechenuebersicht.md)                  | Küchenübersicht mit Allergien                                                                                      | angenommen                                      |
| [0018](0018-anwesenheit-und-abzeichen.md)          | Anwesenheit, Abzeichen und Abenteuer-Pass                                                                          | angenommen                                      |
| [0019](0019-elternbriefe-und-infos.md)             | Elternbriefe, Infos und Elternabende                                                                               | angenommen                                      |
| [0020](0020-minis-dienstplan.md)                   | Minis-Dienstplan                                                                                                   | angenommen                                      |
| [0021](0021-ursprungs-admin-und-verwaltung.md)     | Ursprungs-Admin und Verwaltung                                                                                     | angenommen                                      |
| [0022](0022-lagerplanung.md)                       | Lagerplanung für echte Konten                                                                                      | angenommen                                      |
| [0023](0023-fundbuero.md)                          | Fundbüro für echte Konten                                                                                          | angenommen                                      |
| [0024](0024-galerie.md)                            | Galerie für echte Konten, vorerst ohne Fotos                                                                       | angenommen                                      |
| [0025](0025-archiv.md)                             | Archiv für echte Konten                                                                                            | angenommen                                      |
| [0026](0026-feedback.md)                           | Feedback & Kontakt für echte Konten                                                                                | angenommen                                      |
| [0027](0027-protokoll.md)                          | Protokoll für echte Konten                                                                                         | angenommen                                      |
| [0028](0028-eigene-bilder.md)                      | Eigene Bilder                                                                                                      | angenommen                                      |
| [0029](0029-fotos-und-anhaenge.md)                 | Fotos in Alben und Anhänge                                                                                         | angenommen                                      |
| [0030](0030-suche.md)                              | Suche im Kopf jeder Seite                                                                                          | angenommen                                      |
| [0031](0031-elternansicht.md)                      | Als Elternteil ansehen                                                                                             | angenommen                                      |
| [0032](0032-formulare-in-teilen.md)                | Lange Formulare in Teilen                                                                                          | angenommen                                      |
| [0033](0033-aktionstag-neues-schnellzugriffe.md)   | Aktionstag, „Neu in der App“, Schnellzugriffe                                                                      | angenommen                                      |
| [0034](0034-papierkorb.md)                         | Papierkorb für echte Konten                                                                                        | angenommen                                      |
| [0035](0035-rechte-einschraenken.md)               | Rechte einer Gruppenleitung einschränken                                                                           | angenommen                                      |
| [0036](0036-gruppenleitungen-planen-mit.md)        | Gruppenleitungen planen mit                                                                                        | angenommen                                      |
| [0037](0037-foto-zum-erkennen.md)                  | Foto zum Erkennen                                                                                                  | angenommen                                      |
| [0038](0038-dabei-bei-aktionen.md)                 | Wer war bei der Aktion dabei                                                                                       | angenommen                                      |
| [0039](0039-gruppenwechsel.md)                     | Gruppenwechsel und Jahreswechsel am Server                                                                         | angenommen                                      |
| [0040](0040-stammblatt.md)                         | Stammblatt am Server                                                                                               | angenommen                                      |
| [0041](0041-google-und-github.md)                  | Einloggen mit Google und GitHub                                                                                    | angenommen                                      |
| [0042](0042-wochenordnung.md)                      | Gottesdienste aus der Wochenordnung                                                                                | angenommen                                      |
| [0043](0043-rezepte-aus-link-und-foto.md)          | Rezepte aus Link und Foto                                                                                          | angenommen                                      |
| [0044](0044-videos-in-alben.md)                    | Videos in Alben                                                                                                    | angenommen                                      |
| [0045](0045-gruppen-unterwegs.md)                  | Sternsingen und Ratschen in Gruppen                                                                                | angenommen                                      |
| [0046](0046-mini-fuehrerschein.md)                 | Mini-Führerschein                                                                                                  | angenommen                                      |
| [0047](0047-patron-teams.md)                       | Patrone für die Minis-Teams                                                                                        | angenommen                                      |
| [0048](0048-kalender-abo.md)                       | Kalender-Abo                                                                                                       | angenommen                                      |
| [0049](0049-mitbringliste.md)                      | Mitbringliste bei Aktionen                                                                                         | angenommen                                      |
| [0050](0050-fahrgemeinschaften.md)                 | Fahrgemeinschaften bei Aktionen                                                                                    | angenommen                                      |
| [0051](0051-lagermodus-offline.md)                 | Lagermodus ohne Internet                                                                                           | angenommen                                      |
| [0052](0052-umfragen.md)                           | Kurze Umfragen                                                                                                     | angenommen                                      |
| [0053](0053-durchs-jahr.md)                        | Durchs Jahr und Erste Schritte                                                                                     | angenommen                                      |
| [0054](0054-sicherung.md)                          | Sicherung der Datenbank                                                                                            | angenommen                                      |
| [0055](0055-nachrichten-aufs-handy.md)             | Nachrichten aufs Handy                                                                                             | angenommen                                      |
| [0056](0056-admin-uebergabe.md)                    | Admin-Übergabe am Server                                                                                           | angenommen                                      |
| [0057](0057-e-mails.md)                            | E-Mails                                                                                                            | angenommen                                      |
