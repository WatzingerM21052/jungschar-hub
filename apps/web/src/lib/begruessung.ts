/** Tageszeitabhängige Begrüßung für die Startseite. */
export function begruessung(jetzt: Date): string {
	const stunde = jetzt.getHours();
	if (stunde < 11) return 'Guten Morgen!';
	if (stunde < 18) return 'Hallo!';
	return 'Guten Abend!';
}
