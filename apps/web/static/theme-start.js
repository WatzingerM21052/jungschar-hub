/*
 * Theme vor dem ersten Bild (Themes-Editor 6.12.): liest die Wahl aus dem
 * Speicher und setzt `data-theme` (und für „Kirchenjahr“ `data-kirchenzeit`)
 * am <html>, bevor die App startet. So blitzt beim Laden nicht erst Wald auf.
 * Dazu Hell/Dunkel (7.12.): `data-modus="dunkel"` bei „Dunkel“ oder bei
 * „Wie das Gerät“ auf einem dunklen Gerät, wie `lib/darstellung/modus.svelte.ts`.
 * Eigene Datei statt Inline-Skript, damit eine spätere CSP ohne
 * 'unsafe-inline' auskommt. Die Liste muss zu `lib/darstellung/themes.svelte.ts`
 * passen (geprüft in themes.spec.ts).
 */
(function () {
	var THEMES = ['wald', 'klar', 'bento', 'kirchenjahr', 'abenteuer', 'zelt', 'alm', 'hofkirchen', 'wiese'];
	var ZEITEN = ['advent', 'weihnachten', 'jahreskreis', 'fastenzeit', 'ostern', 'pfingsten'];
	var el = document.documentElement;
	var theme = 'wald';
	try {
		var t = localStorage.getItem('jh.theme');
		if (THEMES.indexOf(t) >= 0) theme = t;
		var z = localStorage.getItem('jh.kirchenzeit');
		if (ZEITEN.indexOf(z) >= 0) el.setAttribute('data-kirchenzeit', z);
		var m = localStorage.getItem('jh.modus');
		if (
			m === 'dunkel' ||
			(m === 'geraet' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches)
		)
			el.setAttribute('data-modus', 'dunkel');
	} catch {
		/* kein Speicher: Standard */
	}
	el.setAttribute('data-theme', theme);
})();
