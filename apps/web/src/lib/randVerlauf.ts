/*
 * Randverlauf für waagrechte Reihen (Design-Audit, H-FAD-07): Wo es links oder
 * rechts weitergeht, läuft der Rand weich aus. Als `{@attach randVerlauf}` an
 * die scrollende Reihe; das Aussehen steht in `tokens.css` (`data-mehr`).
 * Steht in der Reihe nichts Bedienbares, kommt man sonst nur mit Maus oder
 * Finger weiter: Dann ist sie selbst mit Tab erreichbar (H-BAR-03).
 */
export function mehrAnDenRaendern(stand: number, sichtbar: number, gesamt: number): string {
	const ende = gesamt - sichtbar;
	if (ende <= 1) return '';
	return [stand > 1 && 'links', stand < ende - 1 && 'rechts'].filter(Boolean).join(' ');
}

export function randVerlauf(reihe: HTMLElement): () => void {
	const messen = () => {
		const mehr = mehrAnDenRaendern(reihe.scrollLeft, reihe.clientWidth, reihe.scrollWidth);
		const selbst = !!mehr && !reihe.querySelector('a[href], button, input, select, [tabindex]');
		if (selbst) reihe.tabIndex = 0;
		else if (reihe.getAttribute('tabindex') === '0') reihe.removeAttribute('tabindex');
		if ((reihe.dataset.mehr ?? '') === mehr) return;
		if (mehr) reihe.dataset.mehr = mehr;
		else delete reihe.dataset.mehr;
	};
	const groesse = new ResizeObserver(messen);
	groesse.observe(reihe);
	// Kommen Einträge dazu, ändert sich die Reihe selbst nicht in der Größe.
	const inhalt = new MutationObserver(messen);
	inhalt.observe(reihe, { childList: true, subtree: true, characterData: true });
	reihe.addEventListener('scroll', messen, { passive: true });
	messen();
	return () => {
		groesse.disconnect();
		inhalt.disconnect();
		reihe.removeEventListener('scroll', messen);
	};
}
