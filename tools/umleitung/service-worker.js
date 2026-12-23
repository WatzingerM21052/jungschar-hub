// Löst den Service Worker der alten Adresse ab (Entscheidung 0006): räumt den
// Speicher auf, meldet sich ab und lädt offene Fenster neu, die dann weiterleiten.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (ereignis) => {
	ereignis.waitUntil(
		(async () => {
			for (const name of await caches.keys())
				if (name.startsWith('hub-') || name === 'jh-netz-zuerst') await caches.delete(name);
			await self.clients.claim();
			const fenster = await self.clients.matchAll({ type: 'window' });
			await self.registration.unregister();
			for (const f of fenster) f.navigate(f.url).catch(() => {});
		})()
	);
});
