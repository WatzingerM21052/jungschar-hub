<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { tick, untrack } from 'svelte';
	import BottomSheet from './BottomSheet.svelte';
	import Icon from './Icon.svelte';
	import KindMarke from './KindMarke.svelte';
	import type { Aufgabe } from '#lib/aufgaben.ts';
	import type { FamilienKind } from '#lib/demo/familie.svelte.ts';
	import { aufgabenKurz } from '#lib/startseite.ts';

	/*
	 * Aufgaben der Startseite (Rework P6, Spez. §2 Nr. 3, Brief §6.1): eine
	 * kompakte Zeile „3 offen · 1 dringend“. Erst ein Klick öffnet die sortierte
	 * Liste, ab 960 px als modalen Dialog, darunter als Bottom Sheet. Die Liste
	 * öffnet nie von selbst. Ohne Aufgaben steht ruhig „Alles erledigt“, ohne Klick.
	 *
	 * `aufgaben` kommt fertig sortiert aus `startAufgaben` (Dringendes zuerst).
	 */
	let { aufgaben, kinder }: { aufgaben: Aufgabe[]; kinder: FamilienKind[] } = $props();

	const uid = $props.id();
	const titelId = `aufgaben-${uid}`;

	const kurz = $derived(aufgabenKurz(aufgaben));
	const dringend = $derived(aufgaben.some((a) => a.dringend));

	/** Welche Kinder eine Aufgabe betrifft: der Mini bzw. die Kinder der Gruppe. */
	const kinderDerAufgabe = (a: Aufgabe) =>
		a.mini
			? kinder.filter((k) => k.vorname === a.mini)
			: kinder.filter((k) => (k.gruppen as string[]).includes(a.gruppe ?? ''));

	let offen = $state(false);
	let knopf = $state<HTMLButtonElement>();
	let dialog = $state<HTMLDialogElement>();
	let titel = $state<HTMLHeadingElement>();

	// Gleiche Grenze wie Glocke und Profilmenü.
	let pc = $state(true);
	if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
		const breit = window.matchMedia('(min-width: 960px)');
		pc = breit.matches;
		$effect(() => {
			const folgen = (e: MediaQueryListEvent) => {
				schliessen(false);
				pc = e.matches;
			};
			breit.addEventListener('change', folgen);
			return () => breit.removeEventListener('change', folgen);
		});
	}

	async function oeffnen() {
		offen = true;
		// Nach `tick` ist der Dialog bzw. das Sheet offen (Effekte unten und in `BottomSheet`).
		await tick();
		titel?.focus();
	}

	function schliessen(fokusZurueck = true) {
		if (!offen) return;
		offen = false;
		if (fokusZurueck) knopf?.focus();
	}

	// Dialog am PC folgt dem Zustand.
	$effect(() => {
		if (!dialog) return;
		if (offen && !dialog.open) dialog.showModal();
		if (!offen && dialog.open) dialog.close();
	});

	// Die letzte Aufgabe ist erledigt, während die Liste offen ist: schließen.
	$effect(() => {
		if (aufgaben.length === 0) untrack(() => schliessen(false));
	});

	// Routenwechsel schließt. Ein Eintrag schließt beim Klick selbst.
	let letzterPfad = page.url.pathname;
	$effect(() => {
		const pfad = page.url.pathname;
		untrack(() => {
			if (pfad === letzterPfad) return;
			letzterPfad = pfad;
			schliessen(false);
		});
	});
</script>

{#snippet liste()}
	<div class="kopf">
		<h2 id={titelId} bind:this={titel} tabindex="-1">Aufgaben</h2>
		<button type="button" class="zu" aria-label="Schließen" onclick={() => schliessen()}>
			<Icon name="x" groesse={20} />
		</button>
	</div>
	<ul class="liste">
		{#each aufgaben as a (a.id)}
			<li>
				<a
					class="eintrag"
					class:dringend={a.dringend}
					href={resolve(a.pfad as '/')}
					onclick={() => schliessen(false)}
				>
					{#if a.dringend}
						<span class="punkt" aria-hidden="true"></span><span class="vorlesen">dringend: </span>
					{/if}
					{#each kinderDerAufgabe(a) as kind (kind.id)}<KindMarke {kind} groesse={30} />{/each}
					<span class="eintrag-text">
						<strong>{a.text}</strong>
						<span>{a.unter}</span>
					</span>
					<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse={18} /></span>
				</a>
			</li>
		{/each}
	</ul>
{/snippet}

{#if aufgaben.length === 0}
	<p class="zeile ruhig theme-karte">
		<span class="symbol gut" aria-hidden="true"><Icon name="circle-check" groesse={22} /></span>
		<span class="text">
			<span class="ueber">Aufgaben</span>
			<strong>Alles erledigt</strong>
		</span>
	</p>
{:else}
	<button
		bind:this={knopf}
		type="button"
		class="zeile theme-karte"
		aria-haspopup="dialog"
		aria-label="Aufgaben: {kurz}"
		onclick={oeffnen}
	>
		<span class="symbol" aria-hidden="true">
			<Icon name="list-checks" groesse={22} />
			{#if dringend}<span class="punkt am-symbol"></span>{/if}
		</span>
		<span class="text">
			<span class="ueber">Aufgaben</span>
			<strong>{kurz}</strong>
		</span>
		<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse={20} /></span>
	</button>

	{#if pc}
		<dialog
			bind:this={dialog}
			class="aufgaben-dialog"
			aria-labelledby={titelId}
			onclose={() => {
				// Esc schließt am Zustand vorbei.
				if (!dialog?.open && offen) schliessen();
			}}
			onclick={(e) => {
				// Klick auf den abgedunkelten Hintergrund schließt.
				if (e.target === dialog) schliessen();
			}}
		>
			{#if offen}<div class="inhalt">{@render liste()}</div>{/if}
		</dialog>
	{:else}
		<BottomSheet
			{offen}
			onschliessen={() => schliessen()}
			klasse="aufgaben-sheet"
			ariaLabelledby={titelId}
		>
			{@render liste()}
		</BottomSheet>
	{/if}
{/if}

<style>
	/* Die Zeile: eine ruhige Fläche, als Knopf mindestens 64 px hoch. */
	.zeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		width: 100%;
		min-height: 68px;
		margin: 0;
		padding: var(--abstand-3) var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		text-align: left;
	}
	button.zeile {
		cursor: pointer;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}
	button.zeile:hover {
		border-color: var(--akzent);
		background: var(--farbe-petrol-50);
	}
	.symbol {
		position: relative;
		width: 44px;
		height: 44px;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		background: var(--akzent-hell);
		color: var(--navigation);
	}
	.symbol.gut {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.ueber {
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.text strong {
		font-size: 17px;
		font-variant-numeric: tabular-nums;
	}
	.pfeil {
		flex-shrink: 0;
		display: flex;
		color: var(--akzent);
	}

	/* Dringend wie in der Leitung: gelber Punkt mit Ring (Design-Runde D1). */
	.punkt {
		width: 10px;
		height: 10px;
		flex-shrink: 0;
		border-radius: 50%;
		background: var(--farbe-gelb);
		box-shadow: 0 0 0 3px var(--farbe-ocker-hell);
	}
	.punkt.am-symbol {
		position: absolute;
		top: 1px;
		right: 1px;
		box-shadow: 0 0 0 3px var(--flaeche);
	}

	/* Dialog am PC in der Optik von `Erklaerung.svelte`. */
	.aufgaben-dialog {
		border: none;
		padding: 0;
		border-radius: var(--radius-gross);
		width: min(520px, calc(100vw - 32px));
		max-height: min(640px, calc(100dvh - 64px));
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
	}
	.aufgaben-dialog::backdrop {
		background: rgba(11, 40, 42, 0.45);
		backdrop-filter: blur(2px);
	}
	@media (prefers-reduced-motion: no-preference) {
		.aufgaben-dialog[open] {
			animation: auf 0.18s ease-out;
		}
	}
	@keyframes auf {
		from {
			opacity: 0;
		}
	}
	.inhalt {
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
	}

	.kopf {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	h2 {
		margin: 0;
		padding-left: var(--abstand-2);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
		outline: none;
	}
	h2:focus-visible {
		outline: 2px solid var(--akzent);
		outline-offset: 2px;
		border-radius: 2px;
	}
	.zu {
		width: 44px;
		height: 44px;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		border: 0;
		border-radius: var(--radius-knopf);
		background: none;
		color: var(--text-leise);
		cursor: pointer;
	}
	.zu:hover,
	.zu:focus-visible {
		background: var(--akzent-hell);
		color: var(--navigation);
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: var(--abstand-1) 0 0;
	}
	.liste li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	.eintrag {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 60px;
		padding: var(--abstand-2);
		border-radius: var(--radius-knopf);
		color: var(--text);
		text-decoration: none;
	}
	.eintrag:hover,
	.eintrag:focus-visible {
		background: var(--akzent-hell);
	}
	.eintrag:focus-visible {
		outline: 2px solid var(--akzent);
		outline-offset: -2px;
	}
	.eintrag-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
		overflow-wrap: anywhere;
	}
	.eintrag-text span {
		font-size: 14px;
		color: var(--text-leise);
	}
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		border: 0;
	}
</style>
