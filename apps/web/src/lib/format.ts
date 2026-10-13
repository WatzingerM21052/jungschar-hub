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
