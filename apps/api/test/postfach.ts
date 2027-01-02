import type { Verbinden } from '../src/mail';

export type Brief = { an: string; betreff: string; text: string; html: string; roh: string };
const auf = (b64: string) =>
	new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));

/** Kleiner Mailserver im Speicher. `ablehnen` bestimmt, welcher Befehl mit welcher Zahl scheitert. */
export function postfach() {
	const p = {
		briefe: [] as Brief[],
		befehle: [] as string[],
		ablehnen: {} as Record<string, number>,
		verbinden: (async () => {
			const hin = new TransformStream<Uint8Array, Uint8Array>();
			const her = new TransformStream<Uint8Array, Uint8Array>();
			const schreiben = her.writable.getWriter();
			const sag = (t: string) =>
				schreiben.write(new Uint8Array(new TextEncoder().encode(t))).catch(() => {});
			void (async () => {
				void sag('220 bereit\r\n');
				let da = '';
				let inhalt = false;
				let an = '';
				const lesen = hin.readable.getReader();
				for (;;) {
					const { value, done } = await lesen.read();
					if (done) return;
					da += new TextDecoder().decode(value);
					const ende = inhalt ? '\r\n.\r\n' : '\r\n';
					const i = da.indexOf(ende);
					if (i < 0) continue;
					const zeile = da.slice(0, i);
					da = da.slice(i + ende.length);
					if (inhalt) {
						inhalt = false;
						const betreff = auf(/=\?UTF-8\?B\?(.+?)\?=/.exec(zeile)![1]);
						const teil = (art: string) =>
							auf(
								zeile
									.split(`Content-Type: text/${art};`)[1]
									.split('\r\n\r\n')[1]
									.split('\r\n--')[0]
									.replaceAll('\r\n', '')
							);
						p.briefe.push({ an, betreff, text: teil('plain'), html: teil('html'), roh: zeile });
						void sag('250 angenommen\r\n');
						continue;
					}
					p.befehle.push(zeile);
					const wort = zeile.split(' ')[0];
					if (p.ablehnen[wort]) void sag(`${p.ablehnen[wort]} nein\r\n`);
					else if (wort === 'EHLO') void sag('250-hallo\r\n250-SIZE 1000\r\n250 AUTH PLAIN\r\n');
					else if (wort === 'AUTH') void sag('235 ok\r\n');
					else if (wort === 'DATA') (void sag('354 los\r\n'), (inhalt = true));
					else if (wort !== 'QUIT') {
						if (wort === 'RCPT') an = /<(.+)>/.exec(zeile)![1];
						void sag('250 ok\r\n');
					}
				}
			})().catch(() => {});
			return {
				readable: her.readable,
				writable: hin.writable,
				close: async () => void (await schreiben.close().catch(() => {}))
			};
		}) as Verbinden
	};
	return p;
}
