import { LOGO } from './mailLogo';

/*
 * Aussehen aller E-Mails (Entscheidung 0057). Jede gibt es zweimal: gestaltet und
 * als reiner Text. Mailprogramme können nur Tabellen und Stile direkt am Element.
 * Nichts wird nachgeladen: Das Logo hängt an, so erfährt niemand, wer wann liest.
 */
export type Mail = {
	an: string;
	betreff: string;
	/** Große Überschrift. Ohne steht dort der Betreff. */
	titel?: string;
	text: string;
	code?: string;
	knopf?: { text: string; link: string };
	/** Wie lange etwas gilt. */
	gilt?: string;
	/** Was tun, wenn man es nicht selbst war. */
	fremd?: string;
};
const FUSS = 'Diese Nachricht kommt automatisch.';

export const alsText = (m: Mail, app: string): string =>
	[
		'Hallo!',
		m.text,
		m.code && `Dein Code: ${m.code}`,
		m.knopf && `${m.knopf.text}:\n${m.knopf.link}`,
		m.gilt,
		m.fremd,
		`Jungschar-Hub\n${app}\n${FUSS}`
	]
		.filter(Boolean)
		.join('\n\n');

/** Namen stammen von Menschen: Ohne das könnte jemand eigenen Inhalt in die E-Mail schreiben. */
const h = (s: string) =>
	s.replace(/[&<>"']/g, (z) => `&#${z.charCodeAt(0)};`).replaceAll('\n', '<br>');

const SCHRIFT = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const TINTE = '#12343a';
const LEISE = '#4b6468';
const PETROL = '#04707a';
const tabelle = (stil: string, inhalt: string, mehr = '') =>
	`<table role="presentation" cellpadding="0" cellspacing="0" border="0"${mehr} style="${stil}">${inhalt}</table>`;
const absatz = (s: string, stil = '') =>
	`<p style="margin:0 0 20px;${SCHRIFT};font-size:16px;line-height:1.55;color:${TINTE};${stil}">${s}</p>`;
const leise = `font-size:14px;color:${LEISE};`;

export function alsHtml(m: Mail, app: string): string {
	const k = m.knopf;
	const fussLink = (pfad: string, text: string) =>
		`<a href="${h(app + pfad)}" style="color:${LEISE}">${text}</a>`;
	const inhalt = [
		`<h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;font-weight:bold;color:${TINTE}">${h(m.titel ?? m.betreff)}</h1>`,
		absatz(h(m.text)),
		// Ein Antippen markiert den ganzen Code, wo das Mailprogramm es kann.
		m.code &&
			tabelle(
				'margin:0 0 20px',
				`<tr><td align="center" style="background:#e3f1f1;border:1px solid #b5d6d8;border-radius:12px;padding:18px 12px;font-family:Consolas,Menlo,'Courier New',monospace;font-size:34px;line-height:1.2;font-weight:bold;letter-spacing:6px;color:${TINTE};-webkit-user-select:all;user-select:all">${h(m.code)}</td></tr>`,
				' width="100%"'
			),
		k &&
			tabelle(
				'margin:0 0 20px',
				`<tr><td bgcolor="${PETROL}" style="border-radius:12px"><a href="${h(k.link)}" style="display:inline-block;padding:14px 26px;${SCHRIFT};font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:12px">${h(k.text)}</a></td></tr>`
			),
		m.gilt && absatz(h(m.gilt), leise),
		// Nur bei Links zum Einmal-Gebrauch: Alles andere findet man auch in der App.
		k &&
			m.gilt &&
			!m.code &&
			absatz(
				`Der Knopf geht nicht? Dann kopier diesen Link in den Browser:<br><a href="${h(k.link)}" style="color:${PETROL};word-break:break-all">${h(k.link)}</a>`,
				leise
			),
		m.fremd &&
			tabelle(
				'margin:4px 0 20px',
				`<tr><td style="background:#fbf1e3;border-radius:12px;padding:14px 16px;${SCHRIFT};font-size:14px;line-height:1.5;color:#4a3717">${h(m.fremd)}</td></tr>`,
				' width="100%"'
			)
	]
		.filter(Boolean)
		.join('\n');
	const vorschau = [m.text, m.gilt].filter(Boolean).join(' ');
	return `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${h(m.betreff)}</title></head>
<body style="margin:0;padding:0;background:#eef3f1">
<div style="display:none;max-height:0;overflow:hidden">${h(vorschau)}</div>
${tabelle(
	'background:#eef3f1',
	`<tr><td align="center" style="padding:24px 12px">
${tabelle(
	'max-width:520px',
	`<tr><td style="padding:0 4px 14px">${tabelle(
		'',
		`<tr><td><img src="cid:logo" width="40" height="40" alt="" style="display:block;border:0;border-radius:9px"></td><td style="padding-left:8px;font-family:Georgia,'Times New Roman',serif;font-size:19px;font-weight:bold;color:${TINTE}">Jungschar-Hub</td></tr>`
	)}</td></tr>
<tr><td style="background:#ffffff;border:1px solid #d3e0de;border-top:4px solid ${PETROL};border-radius:16px;padding:28px 24px 8px">
${inhalt}
</td></tr>
<tr><td align="center" style="padding:18px 8px;${SCHRIFT};font-size:13px;line-height:1.6;color:${LEISE}">${FUSS}<br>${fussLink('', 'Zur App')} &nbsp;·&nbsp; ${fussLink('/datenschutz', 'Datenschutz')} &nbsp;·&nbsp; ${fussLink('/impressum', 'Impressum')}</td></tr>`,
	' width="100%"'
)}
</td></tr>`,
	' width="100%"'
)}
</body></html>`;
}

export const logo = LOGO;
