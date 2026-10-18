/**
 * Merker „einmal pro Seitenbesuch“ (Spez. §6): Notfallkarte und Abholung
 * werden beim ersten Zeigen protokolliert, Zu- und wieder Aufklappen oder
 * eine Sprungmarke schreiben nichts Neues. Pro Besuch (z. B. pro Kind) wird
 * ein neuer Merker angelegt.
 */
export type Einmal = (schluessel: string, aktion: () => void) => void;

export function einmalProBesuch(): Einmal {
	const erledigt = new Set<string>();
	return (schluessel, aktion) => {
		if (erledigt.has(schluessel)) return;
		erledigt.add(schluessel);
		aktion();
	};
}
