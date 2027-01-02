<script lang="ts">
	import '@fontsource/dm-sans/400.css';
	import '@fontsource/dm-sans/500.css';
	import '@fontsource/dm-sans/700.css';
	import '@fontsource/dm-serif-display/400.css';
	import '#lib/design/tokens.css';
	import '#lib/design/themes.css';
	import '#lib/design/dunkel.css';
	import '#lib/darstellung/schriften.ts';
	import { asset, resolve } from '$app/paths';
	import { untrack } from 'svelte';
	import { beforeNavigate, goto, onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import AktualisierungsHinweis from '#lib/components/AktualisierungsHinweis.svelte';
	import Festgruss from '#lib/components/jahreskreis/Festgruss.svelte';
	import { neuheitenOffen, ungeseheneNeuheiten } from '#lib/neuInDerApp.svelte.ts';
	import NeuInDerApp from '#lib/components/NeuInDerApp.svelte';
	import AppRahmen from '#lib/components/AppRahmen.svelte';
	import Fusszeile from '#lib/components/Fusszeile.svelte';
	import { bereichDerRoute } from '#lib/demo/bereich.svelte.ts';
	import { istFrei, nurMitKonto } from '#lib/demo/freieSeiten.ts';
	import EchtStart from '#lib/components/echt/EchtStart.svelte';
	import NichtGeladen from '#lib/components/echt/NichtGeladen.svelte';
	import NochNicht from '#lib/components/echt/NochNicht.svelte';
	import SpeichertNochNicht from '#lib/components/echt/SpeichertNochNicht.svelte';
	import { hatInhalte, routeOffen, speichertNochNicht } from '#lib/echt/offen.svelte.ts';
	import { endetAnsicht, inElternansicht } from '#lib/echt/elternansicht.ts';
	import { artVeraltet, geraet } from '#lib/testraum/art.ts';
	import { server } from '#lib/testraum/abgleich.svelte.ts';
	import { kontoStand } from '#lib/testraum/kontoStand.svelte.ts';
	import Meldungen from '#lib/components/Meldungen.svelte';
	import { sitzung } from '#lib/demo/sitzung.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { altesAuspacken } from '#lib/mitnehmen.svelte.ts';
	import { handyLaden } from '#lib/pwa/handyNachrichten.svelte.ts';
	import { pwaStarten } from '#lib/pwa/zustand.svelte.ts';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { seitenAufbau } from '#lib/suche/oeffnen.svelte.ts';
	import type { LayoutProps } from './$types';
	import { bildErsetzen } from '#lib/bilder.ts';
	import { druckBeobachten } from '#lib/drucken.svelte.ts';
	import { scrollStrichStarten } from '#lib/scrollStrich.ts';
	import Feier from '#lib/components/Feier.svelte';
	import { tageszeitAmDokument } from '#lib/tageszeitDokument.ts';
	import {
		theme,
		themeAmDokument,
		themeAnwenden,
		themeEintrag
	} from '#lib/darstellung/themes.svelte.ts';
	import {
		schriftgroesse,
		schriftgroesseAnwenden
	} from '#lib/darstellung/schriftgroesse.svelte.ts';
	import { dunkel, modus, modusAmDokument } from '#lib/darstellung/modus.svelte.ts';

	let { children }: LayoutProps = $props();
	/** Ohne Testperson erreichbar: freie Seiten und, mit echtem Konto, dessen eigene Seiten. */
	const offenOhnePerson = $derived(
		istFrei(page.route.id) || nurMitKonto(page.route.id, server.konto)
	);

	// PWA (Rework P9e2): Verbindung, neue Version und Installation beobachten.
	$effect(() => pwaStarten());
	// Nachrichten aufs Handy (Entscheidung 0055): nach dem Login nachsehen, ein Tipp darauf öffnet die Seite.
	$effect(() => {
		const konto = geraet.echt ? kontoStand.wert?.id : undefined;
		if (konto) void untrack(() => handyLaden(konto));
	});
	$effect(() => {
		const arbeiter = navigator.serviceWorker as ServiceWorkerContainer | undefined;
		const oeffnen = (e: MessageEvent<{ art?: string; weg?: string } | null>) => {
			if (e.data?.art === 'oeffnen') void goto(resolve(e.data.weg as '/'));
		};
		arbeiter?.addEventListener('message', oeffnen);
		return () => arbeiter?.removeEventListener('message', oeffnen);
	});
	// Mitgenommene Aktionen von gestern und früher weg (Entscheidung 0051).
	$effect(() => untrack(() => altesAuspacken(new Date())));
	// Paket 2 (Designplan 29.11.): Tageszeit am <html> für Seitenhimmel und Szenen.
	$effect(() => tageszeitAmDokument());
	// Themes-Editor (6.12.): gewähltes Farbkleid und Zeit des Kirchenjahrs am <html>.
	$effect(() => themeAnwenden(theme()));
	$effect(() => themeAmDokument());
	// Hell/Dunkel (7.12.): eigener Schalter, „Wie das Gerät“ folgt dem Gerät.
	$effect(() => modusAmDokument(modus()));
	$effect(() => schriftgroesseAnwenden(schriftgroesse()));

	// Schwebender Scrollstrich statt Balken mit Rinne (Design-Audit).
	$effect(() => scrollStrichStarten());

	// Fehler beim Laden steigen nicht auf, darum schon beim Einfangen.
	$effect(() => {
		window.addEventListener('error', bildErsetzen, true);
		return () => window.removeEventListener('error', bildErsetzen, true);
	});

	// Druckblätter entstehen erst beim Drucken.
	$effect(() => druckBeobachten());

	// Nach dem Wechsel zwischen Testkonto und echtem Konto nie im alten Zustand weiter (0014).
	// Auf den Login-Seiten endet die Elternansicht (0031), auch das nur mit einem Neuladen.
	beforeNavigate((navigation) => {
		if (navigation.willUnload || !navigation.to) return;
		const ansichtVorbei = inElternansicht() && endetAnsicht(navigation.to.url.pathname);
		if (!artVeraltet() && !ansichtVorbei) return;
		navigation.cancel();
		location.assign(navigation.to.url.href);
	});

	// Sanfte Seitenübergänge, wo der Browser View Transitions kann.
	onNavigate((navigation) => {
		if (!document.startViewTransition) return;
		// Gleiche Seite, nur andere Filter in der URL (z. B. Protokoll, Paket 6): kein Überblenden.
		if (navigation.from?.url.pathname === navigation.to?.url.pathname) return;
		return new Promise((fertig) => {
			// Zeichnet ein ausgelastetes Gerät gerade nicht, wartet der Wechsel nicht darauf.
			setTimeout(fertig, 600);
			document.startViewTransition(async () => {
				fertig();
				await navigation.complete;
			});
		});
	});

	/*
	 * GL zugleich Elternteil: Die wirkende Rolle folgt dem Bereich der Route,
	 * vor dem Rendern der Zielseite. Maßgeblich sind die Familien-Layouts und
	 * das Leitungs-Layout (oben im Script), dieser Effekt deckt die gemeinsamen
	 * Seiten ab (z. B. von „Meine Kinder“ zurück in den Kalender) und wendet
	 * den Bereich nach einem Kontowechsel neu an, auch wenn die Route gleich
	 * bleibt (Review M1). Verfolgt werden Route, Hauptrolle und Person; das
	 * Schreiben läuft in `untrack`.
	 */
	$effect.pre(() => {
		const routeId = page.route.id;
		void demo.hauptrolle;
		void demo.ichId;
		if (geraet.echt) return;
		untrack(() => bereichDerRoute(routeId));
	});

	/*
	 * Szene auf der Fußzeile (Durchsicht 15.11.): Die Startseite hat die
	 * Landschaft, die Leitungsseiten und `/organisation` ihr Dorf
	 * (`leitung/Kulisse.svelte`), alle anderen den Lagerplatz am Tag
	 * (`Wiesenkulisse`). Ruhig bleiben Hilfe & Kinderschutz und die Rechtstexte.
	 */
	const ohneWiese = [
		'/',
		// Der Pass liegt selbst in der Landschaft samt Lagerplatz (User 12.12.).
		'/mehr/pass',
		'/organisation',
		'/hilfe',
		'/impressum',
		'/datenschutz',
		'/nutzungsbedingungen'
	];
	/*
	 * Tageszeit überall (12.12.): Seitenhimmel auf allen Seiten außer
	 * der Familien-Startseite und dem Pass, die ihre eigene Landschaft mit Himmel haben.
	 */
	const mitHimmel = $derived(
		!(page.route.id === '/' && demo.rolle !== 'leitung') && page.route.id !== '/mehr/pass'
	);
	const nurFormular = $derived(
		['/einrichten', '/einladung', '/neues-passwort'].includes(page.route.id ?? '')
	);
	const mitWiese = $derived(
		!!page.route.id && !ohneWiese.includes(page.route.id) && !page.route.id.startsWith('/leitung')
	);

	// Verteidigung unabhängig vom Timing (Review, Race Browser-Zurück beim
	// Ausloggen): Der Wächter in +layout.ts kann durch eine überholende
	// clientseitige Navigation umgangen werden (RollenSchalter `raus()` meldet
	// erst nach dem `goto` ab). Dieser Effekt greift zusätzlich hier: Sobald
	// `sitzung.angemeldet` auf einer nicht-freien Route falsch wird, navigieren
	// wir sofort weg. Das Markup unten rendert für diesen Fall ohnehin keine
	// `children()`, damit nichts Geschütztes zwischen Ausloggen und Ankunft auf
	// /einloggen aufblitzt.
	$effect(() => {
		if (!geraet.echt && !sitzung.angemeldet && !offenOhnePerson) {
			goto(resolve('/einloggen'), { replaceState: true });
		}
	});
</script>

<svelte:head>
	<link rel="icon" type="image/png" href={asset('icons/favicon.png')} />
	<link rel="apple-touch-icon" href={asset('icons/apple-touch-icon.png')} />
	<link rel="manifest" href={asset('manifest.webmanifest')} />
	<meta
		name="theme-color"
		content={dunkel() ? themeEintrag(theme()).leisteDunkel : themeEintrag(theme()).leiste}
	/>
	<title>Jungschar-Hub</title>
</svelte:head>

{#if page.route.id === '/einloggen'}
	{@render children()}
{:else if geraet.echt && !sitzung.angemeldet && !istFrei(page.route.id)}
	<!-- Echtes Konto, aber der Server antwortet nicht: nie eine App zeigen, die nichts speichert. -->
	<div class="schlank-rahmen">
		<main id="inhalt" class="schlank" tabindex="-1"><NichtGeladen /></main>
		<Meldungen />
		<Fusszeile />
	</div>
{:else if !sitzung.angemeldet || nurFormular}
	<!--
		Ohne Login erreichbar sind nur die freien Seiten: /hilfe und seit P4 die
		Ziele des Footers (Wächter in +layout.ts, gleiche Prüfung hier über istFrei). Ohne Login macht der volle Rahmen
		(Rollen-Umschalter, Ausloggen, Konto) keinen Sinn und zeigt sonst eine
		veraltete Identität (K-2, Review Task 2). Für jede andere Route rendern
		wir hier absichtlich nichts: der Effekt oben navigiert weg, aber bis das
		passiert, darf kein geschützter Inhalt im abgemeldeten Rahmen aufblitzen
		(Race Browser-Zurück beim Ausloggen).
		`/einrichten` legt ein echtes Konto an: nie mit Leiste und Menü einer Testperson.
	-->
	{#if offenOhnePerson || nurFormular}
		<div class="schlank-rahmen">
			<main id="inhalt" class="schlank" class:formular={nurFormular} tabindex="-1">
				{@render children()}
				<!-- „Neues Passwort“ hat am Ende selbst einen Link zum Einloggen. -->
				{#if page.route.id !== '/neues-passwort' && !(server.konto && page.route.id === '/einrichten')}
					<a class="zum-login" href={resolve('/einloggen')}
						>{server.konto ? 'Zur Auswahl' : `Zum ${wortschatz.einloggen.name}`}</a
					>
				{/if}
			</main>
			<Meldungen />
			<Fusszeile />
		</div>
	{/if}
{:else}
	<AppRahmen wiese={mitWiese} himmel={mitHimmel}>
		{#if !routeOffen(page.route.id)}
			<NochNicht />
		{:else if page.route.id === '/' && geraet.echt && !hatInhalte()}
			<EchtStart />
		{:else}
			{#if speichertNochNicht(page.route.id)}<SpeichertNochNicht />{/if}
			{#key seitenAufbau()}{@render children()}{/key}
		{/if}
	</AppRahmen>
	{#if !inElternansicht()}
		<!-- Nie zwei Leisten übereinander. -->
		{#if ungeseheneNeuheiten().length || neuheitenOffen()}<NeuInDerApp />{:else}<Festgruss />{/if}
	{/if}
{/if}
<AktualisierungsHinweis />
<Feier />

<style>
	/* Footer auch ohne Login unten (Rework P4), mittig unter der schmalen Spalte. */
	.schlank-rahmen {
		min-height: 100vh;
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
		background: var(--hintergrund);
	}
	.schlank-rahmen > :global(.fusszeile) {
		width: 100%;
		margin-left: auto;
		margin-right: auto;
		--inhalt-breite: 1180px;
	}
	.schlank {
		width: 100%;
		box-sizing: border-box;
		max-width: 1180px;
		margin: 0 auto;
		padding: var(--abstand-4) var(--abstand-4) var(--abstand-6);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-5);
		background: var(--hintergrund);
		outline: none;
	}
	/* Kurze Formulare nicht über die ganze Breite. */
	.schlank.formular {
		max-width: 640px;
	}
	.zum-login {
		align-self: center;
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		padding: 0 var(--abstand-5);
		border-radius: var(--radius-knopf);
		background: var(--akzent-hell);
		color: var(--akzent-dunkel);
		font-weight: 700;
		text-decoration: none;
	}
	.zum-login:hover {
		background: var(--farbe-petrol-100);
	}
	@media (min-width: 960px) {
		.schlank {
			padding: var(--abstand-6) 40px 48px;
		}
	}

	/* Eigenes Bild als Aufnäher (`abzeichenSrc`): rund mit Rand wie die gestickten. */
	:global(img[src$='#rund']) {
		aspect-ratio: 1;
		object-fit: cover;
		border-radius: 50%;
		border: 3px solid var(--farbe-petrol-500);
	}
</style>
