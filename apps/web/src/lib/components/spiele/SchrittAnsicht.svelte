<script lang="ts">
	import { fly } from 'svelte/transition';
	import Icon from '#lib/components/Icon.svelte';
	import SpielBild from '#lib/components/spiele/SpielBild.svelte';
	import type { Spiel } from '#lib/demo/spiele.ts';
	import { feiern } from '#lib/feier.svelte.ts';
	import { ruhig } from '#lib/rueckmeldung.ts';

	/*
	 * Schritt-Ansicht (Entwurfsrunde 30.11., User: „lebendiger“): ein Schritt
	 * je Bildschirm, groß genug, um ihn in der Gruppenstunde aus der Hand zu
	 * lesen. Oben das Stimmungsbild des Spiels, darunter ein Wanderweg mit
	 * einer Station je Schritt. Der Text gleitet aus der Richtung herein, in
	 * die man blättert; Pfeiltasten und Wischen gehen auch. Am Ende „Los
	 * geht’s!“ mit Konfetti. Knöpfe bewegen sich nie.
	 */
	let {
		spiel,
		schritte,
		offen = $bindable(false)
	}: { spiel: Spiel; schritte: string[]; offen?: boolean } = $props();

	let dialog = $state<HTMLDialogElement>();
	let nr = $state(0);
	let richtung = $state(1);
	const letzter = $derived(nr === schritte.length - 1);
	const still = ruhig();

	$effect(() => {
		if (!dialog) return;
		if (offen && !dialog.open) {
			nr = 0;
			dialog.showModal();
		} else if (!offen && dialog.open) dialog.close();
	});

	function gehe(d: number) {
		const ziel = nr + d;
		if (ziel < 0 || ziel >= schritte.length) return;
		richtung = d;
		nr = ziel;
	}
	function weiter() {
		if (letzter) {
			feiern();
			offen = false;
		} else gehe(1);
	}
	function taste(e: KeyboardEvent) {
		if (e.key === 'ArrowRight') gehe(1);
		else if (e.key === 'ArrowLeft') gehe(-1);
	}
	let startX: number | null = null;
	function runter(e: PointerEvent) {
		startX = e.clientX;
	}
	function hoch(e: PointerEvent) {
		if (startX === null) return;
		const dx = e.clientX - startX;
		startX = null;
		if (Math.abs(dx) > 50) gehe(dx < 0 ? 1 : -1);
	}

	/* Wanderweg: Stationen auf einer Welle, gleichmäßig verteilt. */
	const stationen = $derived(
		schritte.map((_, i) => {
			const x = schritte.length === 1 ? 150 : 20 + (260 * i) / (schritte.length - 1);
			return { x, y: 22 + Math.sin((x / 260) * Math.PI * 2) * 9 };
		})
	);
	const weg = $derived(
		Array.from({ length: 27 }, (_, i) => {
			const x = i * 11.5;
			return `${i ? 'L' : 'M'}${x} ${22 + Math.sin((x / 260) * Math.PI * 2) * 9}`;
		}).join(' ')
	);
</script>

<dialog
	bind:this={dialog}
	class="schritte-dialog"
	aria-labelledby="schritt-titel"
	onclose={() => (offen = false)}
	onkeydown={taste}
>
	<div class="kopf">
		<SpielBild {spiel} />
		<div class="kopf-text">
			<h2 id="schritt-titel">{spiel.titel}</h2>
		</div>
		<button
			type="button"
			class="zu"
			aria-label="Schritt-Ansicht schließen"
			onclick={() => (offen = false)}
		>
			<Icon name="x" groesse={20} />
		</button>
	</div>

	<!-- User 30.11.: Die Stationen sind anklickbar und springen zum Schritt. -->
	<div class="pfad">
		<svg viewBox="0 0 300 44" aria-hidden="true">
			<path d={weg} class="wegspur" />
			{#each stationen as s, i (i)}
				<circle
					cx={s.x}
					cy={s.y}
					r={i === nr ? 9 : 6}
					class={['station', { fertig: i < nr, jetzt: i === nr }]}
				/>
				{#if i === nr}<circle cx={s.x} cy={s.y} r="14" class="ring" />{/if}
			{/each}
		</svg>
		{#each stationen as s, i (i)}
			<button
				type="button"
				class="sprung"
				style:left="{(s.x / 300) * 100}%"
				style:top="{(s.y / 44) * 100}%"
				aria-label="Zu Schritt {i + 1}"
				aria-current={i === nr ? 'step' : undefined}
				onclick={() => {
					richtung = i < nr ? -1 : 1;
					nr = i;
				}}
			></button>
		{/each}
	</div>
	<p class="stand">Schritt {nr + 1} von {schritte.length}</p>

	<div class="buehne" onpointerdown={runter} onpointerup={hoch} role="presentation">
		{#key nr}
			<div
				class="schritt"
				in:fly={{ x: richtung * 60, duration: still ? 0 : 280 }}
				aria-live="polite"
			>
				<span class="zahl" aria-hidden="true">{nr + 1}</span>
				<p>{schritte[nr]}</p>
			</div>
		{/key}
	</div>

	<div class="knoepfe">
		<button type="button" class="zurueck" onclick={() => gehe(-1)} disabled={nr === 0}>
			<Icon name="chevron-left" groesse={20} /> Zurück
		</button>
		<button type="button" class={['weiter', { los: letzter }]} onclick={weiter}>
			{#if letzter}Los geht’s!{:else}Weiter <Icon name="chevron-right" groesse={20} />{/if}
		</button>
	</div>
</dialog>

<style>
	.schritte-dialog {
		width: min(560px, 100vw);
		max-width: 100vw;
		height: min(760px, 100dvh);
		max-height: 100dvh;
		padding: 0;
		border: 0;
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		color: var(--text);
		overflow: hidden;
	}
	.schritte-dialog[open] {
		display: flex;
		flex-direction: column;
	}
	.schritte-dialog::backdrop {
		background: rgb(11 30 32 / 0.6);
	}
	@media (max-width: 600px) {
		.schritte-dialog {
			border-radius: 0;
			height: 100dvh;
		}
	}
	.kopf {
		position: relative;
		height: 132px;
		flex: none;
	}
	.kopf-text {
		position: absolute;
		inset: auto 0 0;
		padding: var(--abstand-5) var(--abstand-4) var(--abstand-3);
		background: linear-gradient(to top, rgb(0 0 0 / 0.5), transparent);
	}
	h2 {
		margin: 0;
		color: #fff;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		text-shadow: 0 1px 3px rgb(0 0 0 / 0.4);
	}
	.zu {
		position: absolute;
		top: var(--abstand-2);
		right: var(--abstand-2);
		width: 44px;
		height: 44px;
		border-radius: 50%;
		border: 0;
		display: grid;
		place-items: center;
		/* Im Dunkeln dunkles Glas statt weißem Kreis (12.12.). */
		background: color-mix(in srgb, var(--flaeche) 92%, transparent);
		color: var(--text);
		cursor: pointer;
	}
	.pfad {
		position: relative;
		margin: var(--abstand-3) var(--abstand-4) 0;
	}
	.pfad svg {
		display: block;
		width: 100%;
		aspect-ratio: 300 / 44;
	}
	/* Unsichtbare 44-px-Fläche über jeder Station; der Punkt selbst ist im SVG. */
	.sprung {
		position: absolute;
		width: 44px;
		height: 44px;
		margin: -22px 0 0 -22px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: none;
		cursor: pointer;
	}
	.sprung:hover:not([aria-current]) {
		background: rgb(201 165 110 / 0.18);
	}
	.sprung:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: -6px;
	}
	.wegspur {
		fill: none;
		stroke: #e3d3ad;
		stroke-width: 6;
		stroke-linecap: round;
	}
	.station {
		fill: #fff;
		stroke: #c9a56e;
		stroke-width: 2.5;
		transition:
			r 0.25s,
			fill 0.25s;
	}
	.station.fertig {
		fill: var(--akzent);
		stroke: var(--akzent);
	}
	.station.jetzt {
		fill: var(--farbe-gelb);
		stroke: #b88a12;
	}
	.ring {
		fill: none;
		stroke: var(--farbe-gelb);
		stroke-width: 2;
		opacity: 0.6;
	}
	@media (prefers-reduced-motion: no-preference) {
		.ring {
			animation: puls 1.8s ease-out infinite;
			transform-box: fill-box;
			transform-origin: center;
		}
	}
	@keyframes puls {
		from {
			opacity: 0.7;
			scale: 0.7;
		}
		to {
			opacity: 0;
			scale: 1.4;
		}
	}
	.stand {
		margin: 0;
		text-align: center;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.buehne {
		flex: 1;
		display: grid;
		overflow: hidden;
		padding: var(--abstand-4) var(--abstand-5);
		touch-action: pan-y;
	}
	.schritt {
		grid-area: 1 / 1;
		align-self: center;
		display: grid;
		justify-items: center;
		gap: var(--abstand-4);
		text-align: center;
	}
	.zahl {
		width: 84px;
		height: 84px;
		border-radius: var(--radius-blatt-a, 50%);
		display: grid;
		place-items: center;
		background: var(--akzent-hell);
		color: var(--text-stark);
		font-family: var(--schrift-anzeige);
		font-size: 52px;
		line-height: 1;
	}
	.schritt p {
		margin: 0;
		max-width: 26ch;
		font-size: clamp(1.25rem, 4.6vw, 1.6rem);
		line-height: 1.4;
	}
	.knoepfe {
		display: grid;
		grid-template-columns: 1fr 1.4fr;
		gap: var(--abstand-2);
		padding: var(--abstand-3) var(--abstand-4) max(var(--abstand-4), env(safe-area-inset-bottom));
	}
	.knoepfe button {
		min-height: 52px;
		border-radius: var(--radius-mittel);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--abstand-1);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.zurueck {
		border: 1px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text);
	}
	.zurueck:disabled {
		opacity: 0.45;
		cursor: default;
	}
	.weiter {
		border: 0;
		background: var(--navigation);
		color: #fff;
	}
	.weiter:hover {
		background: var(--akzent);
	}
	.weiter.los {
		background: var(--farbe-gelb);
		color: #3b2a00;
	}
	.knoepfe button:focus-visible,
	.zu:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
</style>
