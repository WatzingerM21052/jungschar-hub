/** Bausteine aus der Web-Crypto-Schnittstelle, sonst nichts Eigenes. */
const text = new TextEncoder();

export function alsBase64(b: Uint8Array): string {
	// In Stücken: Zu viele Werte auf einmal sprengen den Aufruf.
	let s = '';
	for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
	return btoa(s);
}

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

/** Für jeden Zweck ein eigenes Etikett, damit kein Wert für etwas anderes gilt. */
export type Zweck =
	| 'passwort'
	| 'salz'
	| 'bremse'
	| 'faktor'
	| 'notfall'
	| 'aufgabe'
	| 'einladung'
	| 'notfallkarte'
	| 'erkennungsfoto'
	| 'passwort-link'
	| 'mail-code'
	| 'stammblatt'
	| 'hinweis'
	| 'anbieter'
	| 'kalender-abo'
	| 'fahrt'
	| 'sicherung';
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

const IV_BYTES = 12;
const aesKey = async (pfeffer: Pfeffer, zweck: Zweck, id: string) =>
	crypto.subtle.importKey('raw', new Uint8Array(await pfeffer(zweck, id)), 'AES-GCM', false, [
		'encrypt',
		'decrypt'
	]);
const gebunden = (iv: Uint8Array<ArrayBuffer>, id: string) => ({
	name: 'AES-GCM',
	iv,
	additionalData: text.encode(id)
});

/** AES-256-GCM. Schlüssel und Inhalt hängen an `id`: In einer anderen Zeile ist der Wert unlesbar. */
export async function verschluesseln(
	pfeffer: Pfeffer,
	zweck: Zweck,
	id: string,
	klar: Uint8Array<ArrayBuffer>
): Promise<string> {
	const iv = zufall(IV_BYTES);
	const zu = await crypto.subtle.encrypt(gebunden(iv, id), await aesKey(pfeffer, zweck, id), klar);
	return `${alsBase64(iv)}.${alsBase64(new Uint8Array(zu))}`;
}
/** Wirft, wenn der Wert verändert wurde oder zu einer anderen `id` gehört. */
export async function entschluesseln(
	pfeffer: Pfeffer,
	zweck: Zweck,
	id: string,
	wert: string
): Promise<Uint8Array<ArrayBuffer>> {
	const [iv, zu] = wert.split('.').map((x) => Uint8Array.from(atob(x), (z) => z.charCodeAt(0)));
	if (iv?.length !== IV_BYTES || !zu) throw new Error('unlesbar');
	return new Uint8Array(
		await crypto.subtle.decrypt(gebunden(iv, id), await aesKey(pfeffer, zweck, id), zu)
	);
}

/** Wie `verschluesseln`, aber als Bytes: für ganze Dateien. Vorne steht der Zufallswert. */
export async function einpacken(
	pfeffer: Pfeffer,
	id: string,
	klar: Uint8Array<ArrayBuffer>
): Promise<Uint8Array<ArrayBuffer>> {
	const iv = zufall(IV_BYTES);
	const key = await aesKey(pfeffer, 'sicherung', id);
	const zu = new Uint8Array(await crypto.subtle.encrypt(gebunden(iv, id), key, klar));
	const alles = new Uint8Array(IV_BYTES + zu.length);
	alles.set(iv);
	alles.set(zu, IV_BYTES);
	return alles;
}
/** Wirft bei falschem Schlüssel, veränderten oder vertauschten Dateien. */
export async function auspacken(
	pfeffer: Pfeffer,
	id: string,
	alles: Uint8Array<ArrayBuffer>
): Promise<Uint8Array<ArrayBuffer>> {
	const key = await aesKey(pfeffer, 'sicherung', id);
	const iv = alles.slice(0, IV_BYTES);
	return new Uint8Array(await crypto.subtle.decrypt(gebunden(iv, id), key, alles.slice(IV_BYTES)));
}
