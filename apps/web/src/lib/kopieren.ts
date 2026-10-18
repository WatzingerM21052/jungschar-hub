import { melden } from './meldung.svelte';

/**
 * Text in die Zwischenablage legen und kurz bestätigen. Geht das nicht (alter
 * Browser, keine Berechtigung), bitten wir ums Markieren: Links und Codes
 * stehen immer auch als markierbarer Text da.
 */
export async function kopieren(text: string, erfolg: string): Promise<boolean> {
	try {
		await navigator.clipboard.writeText(text);
		melden(erfolg);
		return true;
	} catch {
		melden('Kopieren nicht möglich, bitte markieren.');
		return false;
	}
}
