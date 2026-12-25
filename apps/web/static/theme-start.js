/*
 * Theme vor dem ersten Bild (Themes-Editor 6.12.): liest die Wahl aus dem
 * Speicher und setzt `data-theme` (und für „Kirchenjahr“ `data-kirchenzeit`)
 * am <html>, bevor die App startet. So blitzt beim Laden nicht erst Wald auf.
 * Dazu Hell/Dunkel (7.12.): `data-modus="dunkel"` bei „Dunkel“, bei
 * „Wie das Gerät“ auf einem dunklen Gerät und bei „Nach Tageszeit“ nachts, wie `lib/darstellung/modus.svelte.ts`.
 * Eigene Datei statt Inline-Skript, damit eine spätere CSP ohne
 * 'unsafe-inline' auskommt. Die Liste muss zu `lib/darstellung/themes.svelte.ts`
 * passen (geprüft in themes.spec.ts).
 */
(function () {
	var THEMES = ['wald', 'klar', 'bento', 'kirchenjahr', 'abenteuer', 'zelt', 'alm', 'hofkirchen', 'wiese', 'schlicht', 'kontrast', 'sternenlager'];
	var ZEITEN = ['advent', 'weihnachten', 'jahreskreis', 'fastenzeit', 'ostern', 'pfingsten'];
	var el = document.documentElement;
	var theme = 'wald';
	try {
		var t = localStorage.getItem('jh.theme');
		if (THEMES.indexOf(t) >= 0) theme = t;
		var z = localStorage.getItem('jh.kirchenzeit');
		if (ZEITEN.indexOf(z) >= 0) el.setAttribute('data-kirchenzeit', z);
		var s = localStorage.getItem('jh.schrift');
		if (s === 'gross' || s === 'sehr-gross') el.setAttribute('data-schrift', s);
		var m = localStorage.getItem('jh.modus');
		// „Nach Tageszeit“ (Standard seit 12.12.): dunkel von 21 bis 5 Uhr wie lib/tageszeit.ts;
		// eine feste Zeit von /muster/tageszeit gewinnt (lib/darstellung/uhr.svelte.ts).
		var fest = sessionStorage.getItem('jh.feste-zeit');
		var h = new Date().getHours();
		var nachts = fest ? fest === 'nacht' : h >= 21 || h < 5;
		if (['hell', 'dunkel', 'geraet', 'tageszeit'].indexOf(m) < 0) m = 'tageszeit';
		if (
			m === 'dunkel' ||
			(m === 'tageszeit' && nachts) ||
			(m === 'geraet' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches)
		)
			el.setAttribute('data-modus', 'dunkel');
	} catch {
		/* kein Speicher: Standard */
	}
	el.setAttribute('data-theme', theme);
})();
