import { describe, expect, it } from 'vitest';
import {
	basisAus,
	installLage,
	istAppSeite,
	istThemeWelt,
	mitBasis,
	seitenPfad,
	strategie,
	type Anfrage,
	wartendeVersion
} from './strategie';

const herkunft = 'https://example.org';
const paket = new Set(['/hub/_app/immutable/a.js', '/hub/icons/icon-192.png', '/hub/minis']);
const anfrage = (teil: Partial<Anfrage>): Anfrage => ({
	methode: 'GET',
	url: `${herkunft}/hub/`,
	herkunft,
	basis: '/hub',
	istNavigation: false,
	paket,
	...teil
});

describe('strategie', () => {
	it('Datei aus dem Paket kommt aus dem Speicher', () => {
		expect(strategie(anfrage({ url: `${herkunft}/hub/_app/immutable/a.js` }))).toBe('paket');
		expect(strategie(anfrage({ url: `${herkunft}/hub/icons/icon-192.png?v=1` }))).toBe('paket');
	});

	it('Seitenaufruf: gespeicherte Seite oder App-Hülle', () => {
		expect(strategie(anfrage({ url: `${herkunft}/hub/kalender`, istNavigation: true }))).toBe(
			'seite'
		);
		expect(strategie(anfrage({ url: `${herkunft}/hub/`, istNavigation: true }))).toBe('seite');
		// Eine vorab gebaute Seite steht im Paket und kommt direkt aus dem Speicher.
		expect(strategie(anfrage({ url: `${herkunft}/hub/minis`, istNavigation: true }))).toBe('paket');
	});

	it('greift nicht ein: nicht GET, fremde Herkunft, außerhalb der Basis, Unbekanntes', () => {
		expect(
			strategie(anfrage({ methode: 'POST', url: `${herkunft}/hub/_app/immutable/a.js` }))
		).toBe('nichts');
		expect(
			strategie(
				anfrage({ url: 'https://fremd.example/hub/_app/immutable/a.js', istNavigation: true })
			)
		).toBe('nichts');
		expect(strategie(anfrage({ url: `${herkunft}/anderes/`, istNavigation: true }))).toBe('nichts');
		expect(strategie(anfrage({ url: `${herkunft}/hubx/`, istNavigation: true }))).toBe('nichts');
		expect(strategie(anfrage({ url: `${herkunft}/hub/api/daten` }))).toBe('nichts');
		expect(strategie(anfrage({ url: 'keine adresse' }))).toBe('nichts');
	});

	it('fasst die API nie an, auch nicht als Seitenaufruf', () => {
		const lokal = { basis: '', paket: new Set<string>() };
		for (const istNavigation of [true, false])
			expect(
				strategie(anfrage({ ...lokal, url: `${herkunft}/api/testraum?seit=0`, istNavigation }))
			).toBe('nichts');
	});

	it('ohne Basis (lokal) gilt die ganze Herkunft', () => {
		const lokal = { basis: '', paket: new Set(['/_app/a.js']) };
		expect(strategie(anfrage({ ...lokal, url: `${herkunft}/_app/a.js` }))).toBe('paket');
		expect(strategie(anfrage({ ...lokal, url: `${herkunft}/minis`, istNavigation: true }))).toBe(
			'seite'
		);
	});
});

describe('Welten der Themes (6.12.)', () => {
	it('werden erst bei Bedarf gespeichert, der Wald bleibt im Paket', () => {
		expect(istThemeWelt('/hub/landschaft/alm/ebene-lager.svg')).toBe(true);
		expect(istThemeWelt('landschaft/wiese/ebene-licht.svg')).toBe(true);
		expect(istThemeWelt('/hub/landschaft/ebene-lager.svg')).toBe(false);
		expect(istThemeWelt('/hub/landschaft/kulisse/dorf.svg')).toBe(false);
		// Jahreszeiten: nur die sichtbare, nie alle auf einmal
		expect(istThemeWelt('/hub/landschaft/winter/ebene-wald.svg')).toBe(true);
		expect(istThemeWelt('/hub/landschaft/herbst/alm/ebene-wald.svg')).toBe(true);
		expect(istThemeWelt('/hub/landschaft/winter/wiese.svg')).toBe(true);
		expect(istThemeWelt('/hub/landschaft/wiese.svg')).toBe(false);
		// Szenen je Tageszeit (auch die des Waldes) ebenso erst bei Bedarf
		expect(istThemeWelt('/hub/landschaft/wald/szene-nacht-grusel.svg')).toBe(true);
		expect(istThemeWelt('/hub/landschaft/klar/szene-nacht-nachtwanderung-licht.svg')).toBe(true);
	});

	it('Seitenaufruf aus dem Netz gilt, wenn es die App ist (auch 404.html)', () => {
		expect(istAppSeite(200, 'text/html; charset=utf-8')).toBe(true);
		expect(istAppSeite(404, 'text/html')).toBe(true);
		expect(istAppSeite(503, 'text/html')).toBe(false);
		expect(istAppSeite(200, 'application/json')).toBe(false);
		expect(istAppSeite(0, null)).toBe(false);
	});

	it('Datei zum Nachladen: aus dem Netz, dann gespeichert', () => {
		const nachladen = new Set(['/hub/landschaft/alm/ebene-lager.svg']);
		expect(
			strategie(anfrage({ url: `${herkunft}/hub/landschaft/alm/ebene-lager.svg`, nachladen }))
		).toBe('nachladen');
		expect(
			strategie(anfrage({ url: `${herkunft}/hub/landschaft/zelt/ebene-lager.svg`, nachladen }))
		).toBe('nichts');
	});
});

describe('Pfade', () => {
	it('basisAus, mitBasis, seitenPfad', () => {
		expect(basisAus('/jungschar-hub/service-worker.js')).toBe('/jungschar-hub');
		expect(basisAus('/service-worker.js')).toBe('');
		expect(mitBasis('/hub', '_app/x.js')).toBe('/hub/_app/x.js');
		expect(mitBasis('', '/minis')).toBe('/minis');
		expect(seitenPfad('/hub/minis/', '/hub')).toBe('/hub/minis');
		expect(seitenPfad('/hub/', '/hub')).toBe('/hub/');
		expect(seitenPfad('/hub', '/hub')).toBe('/hub/');
		expect(seitenPfad('/', '')).toBe('/');
	});
});

describe('installLage', () => {
	const android = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) Chrome/130.0 Mobile Safari/537.36';
	const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1';
	const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15';
	const lage = (teil: Partial<Parameters<typeof installLage>[0]>) =>
		installLage({
			installiert: false,
			angebot: false,
			userAgent: android,
			touchPunkte: 5,
			...teil
		});

	it('installiert geht vor, dann das Angebot des Browsers', () => {
		expect(lage({ installiert: true, angebot: true })).toBe('installiert');
		expect(lage({ angebot: true })).toBe('angebot');
	});

	it('iPhone und iPad (auch als „Macintosh“ mit Touch) bekommen die Anleitung', () => {
		expect(lage({ userAgent: iphone })).toBe('ios');
		expect(lage({ userAgent: mac, touchPunkte: 5 })).toBe('ios');
		expect(lage({ userAgent: mac, touchPunkte: 0 })).toBe('sonst');
		expect(lage({})).toBe('sonst');
	});
});

describe('wartendeVersion', () => {
	it('meldet nur, was wirklich neuer ist als die offene Seite', () => {
		expect(wartendeVersion('1798378392364', '1798374435488')).toBe('neuer');
		expect(wartendeVersion('1798374435488', '1798374435488')).toBe('gleich');
		expect(wartendeVersion('1798374435488', '1798378392364')).toBe('aelter');
		expect(wartendeVersion(null, '1798378392364')).toBe('aelter');
	});
});
