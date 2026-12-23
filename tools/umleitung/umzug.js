// Alte Adresse (GitHub Pages) → neue Adresse, mit demselben Pfad (Entscheidung 0006).
(async () => {
	const alt = '/jungschar-hub';
	const pfad = location.pathname.startsWith(alt + '/') ? location.pathname.slice(alt.length) : '/';
	const link = document.getElementById('ziel');
	const ziel = new URL(link.href);
	// Einzeln gesetzt: So bleibt es immer die neue Adresse, auch bei Pfaden wie „//fremd“.
	ziel.pathname = pfad;
	ziel.search = location.search;
	ziel.hash = location.hash;
	link.href = ziel.href;

	const aufraeumen = async () => {
		// Der Test-Code soll nicht an der alten Adresse liegen bleiben.
		localStorage.removeItem('jungschar-hub:testcode');
		const da = await navigator.serviceWorker?.getRegistration(alt + '/');
		if (da?.scope === location.origin + alt + '/') await da.unregister();
		// Nur eigene Speicher: Unter github.io können weitere Projekte liegen.
		for (const name of await caches.keys())
			if (name.startsWith('hub-') || name === 'jh-netz-zuerst') await caches.delete(name);
	};
	await Promise.race([aufraeumen().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
	location.replace(ziel);
})();
