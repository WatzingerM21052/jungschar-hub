/** Bausteine aus der Web-Crypto-Schnittstelle, sonst nichts Eigenes. */
const text = new TextEncoder();

export const alsBase64 = (b: Uint8Array): string => btoa(String.fromCharCode(...b));

/** `null`, wenn es kein gültiges Base64 mit genau dieser Länge ist. */
export function ausBase64(s: unknown, laenge: number): Uint8Array<ArrayBuffer> | null {
	if (typeof s !== 'string' || s.length > 200) return null;
	try {
		const b = Uint8Array.from(atob(s), (z) => z.charCodeAt(0));
		return b.length === laenge && alsBase64(b) === s ? b : null;
	} catch {
		return null;
	}
}

export const zufall = (laenge: number): Uint8Array<ArrayBuffer> =>
	crypto.getRandomValues(new Uint8Array(laenge));

export const abdruck = async (s: string): Promise<Uint8Array> =>
	new Uint8Array(await crypto.subtle.digest('SHA-256', text.encode(s)));

/** Vergleicht immer alle Stellen, damit die Dauer nichts verrät. */
export function gleicheBytes(a: Uint8Array, b: Uint8Array): boolean {
	let anders = a.length ^ b.length;
	for (let i = 0; i < a.length; i++) anders |= a[i] ^ (b[i] ?? 0);
	return anders === 0;
}

/** Vergleicht zwei Texte über die Prüfsumme (auch bei verschiedener Länge gleich schnell). */
export async function gleicherText(a: string, b: string): Promise<boolean> {
	const [x, y] = await Promise.all([abdruck(a), abdruck(b)]);
	return gleicheBytes(x, y);
}

/** Für jeden Zweck ein eigenes Etikett, damit kein Wert für etwas anderes gilt. */
export type Zweck = 'passwort' | 'salz' | 'bremse' | 'faktor' | 'notfall' | 'aufgabe' | 'einladung';
export type Pfeffer = (zweck: Zweck, inhalt: string) => Promise<Uint8Array>;

/** HMAC-SHA-256 mit dem Geheimnis PFEFFER. `null`: nicht oder falsch eingerichtet. */
export async function pfefferAus(geheimnis: string | undefined): Promise<Pfeffer | null> {
	const roh = ausBase64(geheimnis?.trim(), 32);
	if (!roh) return null;
	const schluessel = await crypto.subtle.importKey(
		'raw',
		roh,
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	return async (zweck, inhalt) =>
		new Uint8Array(
			await crypto.subtle.sign('HMAC', schluessel, text.encode(`${zweck}\n${inhalt}`))
		);
}
