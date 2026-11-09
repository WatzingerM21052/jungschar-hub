<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { tick, untrack } from 'svelte';
	import AnsichtWechseln from './AnsichtWechseln.svelte';
	import Icon from './Icon.svelte';
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { abmelden } from '#lib/demo/sitzung.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import type { IconName } from '#lib/icons.ts';
	import { profilAktionIcons, profilMenue } from '#lib/navigation.ts';
	import { ueberlagerung } from '#lib/shell/ueberlagerung.svelte.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Profilmenü (Rework P4, Spez. §3): Das Profilbild rechts in der Kopfleiste
	 * öffnet ab 960 px ein Dropdown (`role="menu"`, Pfeiltasten, roving
	 * tabindex), darunter ein Bottom Sheet als modalen `<dialog>`. Beides aus
	 * dieser Komponente. Der Dialog „Ansicht wechseln“ steht daneben, nie im
	 * Panel (Ergänzung T2, 1): Sonst wertete der Klick-daneben-Handler einen
	 * Klick im Dialog als „außerhalb“, und am Handy verschwände er mit dem Sheet.
	 */
	/**
	 * `fuer`: Für welche Breite diese Instanz zuständig ist. Der AppRahmen hat zwei
	 * Kopfleisten (Handy und PC), je eine ist per CSS ausgeblendet. Sheet und
	 * Wechsel-Dialog rendert nur die passende, sonst hinge ein offenes Modal nach
	 * einem Breitenwechsel unsichtbar in der versteckten Leiste (Review W2).
	 * Ohne Angabe (Komponententest) ist die Instanz immer zuständig.
	 */
	let { fuer }: { fuer?: 'pc' | 'handy' } = $props();

	const konto = $derived(konten[ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)]);
	const eintraege = profilMenue();
	const uid = $props.id();
	const menueId = `profilmenue-${uid}`;
	const kopfId = `${menueId}-kopf`;

	let offen = $state(false);
	let wechselnOffen = $state(false);
	let knopf = $state<HTMLButtonElement>();
	let bereich = $state<HTMLDivElement>();
	let liste = $state<HTMLElement>();
	let sheet = $state<HTMLDialogElement>();
	/** Index des Punkts mit `tabindex=0` im Dropdown (0 = Ansicht wechseln, zuletzt Ausloggen). */
	let aktiv = $state(0);
	/**
	 * War das Menü offen, als der Zeiger aufs Profilbild drückte? Beim Drücken
	 * wandert der Fokus auf den Knopf, `fokusRaus` schließt dann schon, und
	 * `onclick` sähe `offen = false` und öffnete neu (Review W1).
	 */
	let warOffenBeimDruck: boolean | null = null;

	// Gleiche Grenze wie Seitenleiste und untere Leiste (AppRahmen).
	let pc = $state(true);
	const zustaendig = $derived(fuer === undefined || (fuer === 'pc') === pc);
	if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
		const breit = window.matchMedia('(min-width: 960px)');
		pc = breit.matches;
		$effect(() => {
			const folgen = (e: MediaQueryListEvent) => {
				schliessen(false);
				wechselnOffen = false;
				pc = e.matches;
			};
			breit.addEventListener('change', folgen);
			return () => breit.removeEventListener('change', folgen);
		});
	}

	const punkte = () => Array.from(liste?.querySelectorAll<HTMLElement>('[data-punkt]') ?? []);

	async function oeffnen() {
		offen = true;
		ueberlagerung.offen = 'profil';
		aktiv = 0;
		await tick();
		if (!pc && sheet && !sheet.open) sheet.showModal();
		punkte()[0]?.focus();
	}

	/** Klick bzw. Enter aufs Profilbild. Tastatur-Klicks (`detail` 0) kennen keinen Druck. */
	function umschalten(e: MouseEvent) {
		const war = e.detail > 0 && warOffenBeimDruck !== null ? warOffenBeimDruck : offen;
		warOffenBeimDruck = null;
		if (!war) return oeffnen();
		schliessen();
		knopf?.focus();
	}

	function schliessen(fokusZurueck = true) {
		if (!offen) return;
		offen = false;
		if (ueberlagerung.offen === 'profil') ueberlagerung.offen = null;
		if (sheet?.open) sheet.close();
		if (fokusZurueck) knopf?.focus();
	}

	// Öffnet sich die Glocke, geht das Profilmenü zu (Rework P5, Spez. §2).
	$effect(() => {
		if (ueberlagerung.offen !== 'profil' && untrack(() => offen)) schliessen(false);
	});

	// Routenwechsel schließt Menü und Wechsel-Dialog (z. B. Zurück, Review K4).
	// Ein Punkt zur aktuellen Seite ändert den Pfad nicht, er schließt selbst (W3).
	let letzterPfad = page.url.pathname;
	$effect(() => {
		const pfad = page.url.pathname;
		untrack(() => {
			if (pfad === letzterPfad) return;
			letzterPfad = pfad;
			schliessen(false);
			wechselnOffen = false;
		});
	});

	// Am PC schließt ein Klick daneben. Der Fokus bleibt, wo der Klick ihn hinsetzt.
	// Esc hängt am Dokument: Nach einem Klick auf den Kopf liegt der Fokus auf
	// body, nicht im Menü (Review K1).
	$effect(() => {
		if (!offen || !pc) return;
		const daneben = (e: PointerEvent) => {
			if (bereich && !bereich.contains(e.target as Node)) schliessen(false);
		};
		const esc = (e: KeyboardEvent) => {
			if (e.key !== 'Escape') return;
			e.preventDefault();
			schliessen();
		};
		document.addEventListener('pointerdown', daneben);
		document.addEventListener('keydown', esc);
		return () => {
			document.removeEventListener('pointerdown', daneben);
			document.removeEventListener('keydown', esc);
		};
	});

	/** Pfeil hoch/runter, Pos1, Ende im Dropdown (WAI-ARIA Menu Button). */
	function taste(e: KeyboardEvent) {
		const alle = punkte();
		const n = alle.length;
		let ziel: number;
		if (e.key === 'ArrowDown') ziel = (aktiv + 1) % n;
		else if (e.key === 'ArrowUp') ziel = (aktiv - 1 + n) % n;
		else if (e.key === 'Home') ziel = 0;
		else if (e.key === 'End') ziel = n - 1;
		else return;
		e.preventDefault();
		aktiv = ziel;
		alle[ziel]?.focus();
	}

	/** Tab bzw. Umschalt+Tab: Der Fokus geht regulär weiter, das Menü schließt. */
	function fokusRaus(e: FocusEvent) {
		const nach = e.relatedTarget as Node | null;
		if (nach && liste && !liste.contains(nach)) schliessen(false);
	}

	function wechselnZeigen() {
		schliessen(false);
		wechselnOffen = true;
	}

	async function ausloggen() {
		schliessen(false);
		// Erst navigieren, dann ausloggen: sonst rendert +layout.svelte kurz die
		// geschützte Seite im schmalen abgemeldeten Rahmen (F1, Review).
		await goto(resolve('/einloggen'));
		abmelden();
	}

	// Wischen nach unten am Griff bzw. Kopf schließt das Sheet ab 80 px.
	let zugStart: number | null = null;
	let zug = $state(0);
	function ziehenStart(e: PointerEvent) {
		zugStart = e.clientY;
		(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
	}
	function ziehen(e: PointerEvent) {
		if (zugStart !== null) zug = Math.max(0, e.clientY - zugStart);
	}
	function ziehenEnde() {
		if (zugStart === null) return;
		const weit = zug >= 80;
		zugStart = null;
		zug = 0;
		if (weit) schliessen();
	}
</script>

{#snippet kopf()}
	<div class="kopf profil-kopf" id={kopfId}>
		<span class="kreis gross" style="--farbe: {konto.farbe}" aria-hidden="true"
			>{konto.initialen}</span
		>
		<span class="wer">
			<strong>{konto.name}</strong>
			<span class="zusatz">{konto.titel}{konto.zusatz ? ` · ${konto.zusatz}` : ''}</span>
			<span class="email">{konto.email}</span>
		</span>
	</div>
{/snippet}

{#snippet inhalt(icon: IconName, label: string, test = false)}
	<Icon name={icon} groesse={20} /><span class="label">{label}</span>
	{#if test}<span class="test">Testversion</span>{/if}
{/snippet}

<div class="profil" bind:this={bereich}>
	<button
		bind:this={knopf}
		type="button"
		class="profilbild"
		style="--farbe: {konto.farbe}"
		aria-label="Profilmenü öffnen"
		title="Profilmenü"
		aria-haspopup={pc ? 'menu' : 'dialog'}
		aria-expanded={offen}
		aria-controls={offen ? menueId : undefined}
		onpointerdown={() => (warOffenBeimDruck = offen)}
		onclick={umschalten}
	>
		<span class="kreis" aria-hidden="true">{konto.initialen}</span>
	</button>

	{#if pc && offen}
		<div class="dropdown">
			{@render kopf()}
			<ul
				bind:this={liste}
				id={menueId}
				role="menu"
				aria-label="Profilmenü"
				aria-describedby={kopfId}
				tabindex="-1"
				onkeydown={taste}
				onfocusout={fokusRaus}
			>
				<li role="none">
					<button
						type="button"
						role="menuitem"
						data-punkt
						tabindex={aktiv === 0 ? 0 : -1}
						onfocus={() => (aktiv = 0)}
						onclick={wechselnZeigen}
						>{@render inhalt(profilAktionIcons.wechseln, 'Ansicht wechseln', true)}</button
					>
				</li>
				{#each eintraege as e, i (e.id)}
					<li role="none">
						<a
							role="menuitem"
							data-punkt
							href={resolve(e.pfad as '/')}
							tabindex={aktiv === i + 1 ? 0 : -1}
							onfocus={() => (aktiv = i + 1)}
							onclick={() => schliessen(false)}>{@render inhalt(e.icon, e.label)}</a
						>
					</li>
				{/each}
				<li role="separator"></li>
				<li role="none">
					<button
						type="button"
						role="menuitem"
						data-punkt
						tabindex={aktiv === eintraege.length + 1 ? 0 : -1}
						onfocus={() => (aktiv = eintraege.length + 1)}
						onclick={ausloggen}
						>{@render inhalt(profilAktionIcons.ausloggen, wortschatz.ausloggen.name)}</button
					>
				</li>
			</ul>
		</div>
	{/if}
</div>

{#if !pc && zustaendig}
	<dialog
		bind:this={sheet}
		id={menueId}
		class="sheet"
		aria-label="Profilmenü"
		aria-describedby={kopfId}
		oncancel={() => schliessen()}
		onclose={() => {
			// Esc bzw. Zurück-Geste schließen am Zustand vorbei (Ergänzung T2, 3). Das
			// Ereignis kommt verzögert: Ist das Sheet schon wieder offen, nichts tun.
			if (!sheet?.open && offen) schliessen();
		}}
		onclick={(e) => {
			// Tippen auf den abgedunkelten Hintergrund schließt.
			if (e.target === sheet) schliessen();
		}}
	>
		<!-- Inhalt nur, solange es offen ist: kein versteckter Kontoname im Kopf. -->
		{#if offen}
			<div class="panel" style:translate={zug ? `0 ${zug}px` : undefined}>
				<!-- Nur eine Geste zusätzlich: Esc, Zurück und der Hintergrund schließen ebenso. -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					class="zieh"
					onpointerdown={ziehenStart}
					onpointermove={ziehen}
					onpointerup={ziehenEnde}
					onpointercancel={ziehenEnde}
				>
					<span class="griff" aria-hidden="true"></span>
					{@render kopf()}
				</div>
				<ul bind:this={liste}>
					<li>
						<button type="button" data-punkt onclick={wechselnZeigen}
							>{@render inhalt(profilAktionIcons.wechseln, 'Ansicht wechseln', true)}</button
						>
					</li>
					{#each eintraege as e (e.id)}
						<li>
							<a data-punkt href={resolve(e.pfad as '/')} onclick={() => schliessen(false)}
								>{@render inhalt(e.icon, e.label)}</a
							>
						</li>
					{/each}
					<li class="trenner" aria-hidden="true"></li>
					<li>
						<button type="button" data-punkt onclick={ausloggen}
							>{@render inhalt(profilAktionIcons.ausloggen, wortschatz.ausloggen.name)}</button
						>
					</li>
				</ul>
			</div>
		{/if}
	</dialog>
{/if}

{#if zustaendig}
	<AnsichtWechseln bind:offen={wechselnOffen} ongeschlossen={() => knopf?.focus()} />
{/if}

<style>
	/* Rechtsbündig schiebt seit P5 die Glocke davor (`Glocke.svelte`). */
	.profil {
		position: relative;
		flex-shrink: 0;
	}
	/* Profilbild: Initialen-Kreis in der Kontofarbe, 44 × 44 px (Spez. §2). */
	.profilbild {
		width: 44px;
		height: 44px;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: none;
		cursor: pointer;
	}
	.profilbild:focus-visible {
		outline: 2px solid var(--akzent-text);
		outline-offset: 2px;
	}
	.kreis {
		width: 36px;
		height: 36px;
		flex-shrink: 0;
		border-radius: 50%;
		background: var(--farbe);
		color: #ffffff;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: var(--text-klein);
		font-weight: 700;
		box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.85);
		transition: box-shadow 0.15s;
	}
	.profilbild:hover .kreis,
	.profilbild[aria-expanded='true'] .kreis {
		box-shadow: 0 0 0 3px var(--akzent-text);
	}
	.kreis.gross {
		width: 64px;
		height: 64px;
		font-size: 22px;
		box-shadow: none;
	}

	/* Dropdown am PC, rechtsbündig unter dem Profilbild. */
	.dropdown {
		position: absolute;
		top: calc(100% + 8px);
		right: 0;
		z-index: 30;
		/* 320 px, damit „Ansicht wechseln“ neben „Testversion“ in eine Zeile passt. */
		width: 320px;
		max-width: calc(100vw - 32px);
		max-height: calc(100dvh - 80px);
		overflow-y: auto;
		padding: var(--abstand-2);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
	}
	.kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-3);
	}
	.wer {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		line-height: 1.25;
	}
	.wer strong {
		font-size: 16px;
		overflow-wrap: anywhere;
	}
	.zusatz,
	.email {
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: var(--abstand-1) 0 0;
		border-top: 1px solid var(--farbe-linie);
		outline: none;
	}
	[role='separator'],
	.trenner {
		height: 0;
		margin: var(--abstand-1) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	ul a,
	ul button {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		width: 100%;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 0;
		border-radius: var(--radius-knopf);
		background: none;
		color: var(--text);
		font: inherit;
		font-weight: 500;
		text-align: left;
		text-decoration: none;
		cursor: pointer;
	}
	ul a :global(svg),
	ul button :global(svg) {
		flex-shrink: 0;
		color: var(--text-leise);
	}
	ul a:hover,
	ul button:hover,
	ul a:focus-visible,
	ul button:focus-visible {
		background: var(--akzent-hell);
	}
	ul a:focus-visible,
	ul button:focus-visible {
		outline: 2px solid var(--akzent);
		outline-offset: -2px;
	}
	.label {
		flex: 1;
		min-width: 0;
	}
	/* Kleines Kennzeichen „Testversion“ neben „Ansicht wechseln“. */
	.test {
		flex-shrink: 0;
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: var(--text-etikett);
		font-weight: 700;
	}

	/* Bottom Sheet am Handy: unten, höchstens 85 dvh, Inhalt scrollt intern. */
	.sheet {
		margin: auto auto 0;
		width: min(100%, 560px);
		max-width: 100%;
		max-height: 85dvh;
		padding: 0;
		border: 0;
		background: transparent;
		overflow: visible;
	}
	.sheet::backdrop {
		background: rgba(11, 40, 42, 0.45);
	}
	.panel {
		box-sizing: border-box;
		max-height: 85dvh;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 0 var(--abstand-4) calc(var(--abstand-4) + env(safe-area-inset-bottom, 0px));
		border-radius: var(--radius-gross) var(--radius-gross) 0 0;
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
	}
	.zieh {
		touch-action: none;
		cursor: grab;
	}
	.griff {
		display: block;
		width: 40px;
		height: 4px;
		margin: var(--abstand-2) auto var(--abstand-1);
		border-radius: var(--radius-pille);
		background: var(--farbe-linie);
	}
	/* Nur das Panel fährt kurz hoch, keine Klickziele; ohne Bewegung bei reduced motion. */
	@media (prefers-reduced-motion: no-preference) {
		.sheet[open] .panel {
			animation: hoch 0.2s ease-out;
		}
	}
	@keyframes hoch {
		from {
			translate: 0 100%;
		}
	}
</style>
