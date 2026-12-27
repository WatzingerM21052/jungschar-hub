const tag = new Intl.DateTimeFormat('de-AT', { weekday: 'short', day: 'numeric', month: 'short' });
const uhrzeit = new Intl.DateTimeFormat('de-AT', { hour: 'numeric', minute: '2-digit' });

/** „Fr., 16. Okt.“ */
export function formatTag(iso: string): string {
	return tag.format(new Date(iso));
}

/** „16:00“ */
export function formatUhrzeit(iso: string): string {
	return uhrzeit.format(new Date(iso));
}

const datumLang = new Intl.DateTimeFormat('de-AT', {
	weekday: 'long',
	day: 'numeric',
	month: 'long'
});

/** „Dienstag, 13. Oktober“ */
export function formatDatumLang(datum: Date): string {
	return datumLang.format(datum);
}

const tagMitJahr = new Intl.DateTimeFormat('de-AT', {
	day: 'numeric',
	month: 'long',
	year: 'numeric'
});
/** „1. Juni 2025“, für alles, was länger her sein kann. */
export function formatTagJahr(iso: string): string {
	return tagMitJahr.format(new Date(iso.length === 10 ? `${iso}T12:00` : iso));
}

/** „1 Kind“, „2 Kinder“: Zahl mit Einzahl nur bei genau 1. */
export function mehrzahl(n: number, eins: string, viele: string): string {
	return `${n.toLocaleString('de-AT')} ${n === 1 ? eins : viele}`;
}
