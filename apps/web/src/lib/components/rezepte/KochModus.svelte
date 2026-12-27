<script lang="ts">
	import { fly, slide } from 'svelte/transition';
	import Icon from '#lib/components/Icon.svelte';
	import { rezeptMenge, type Rezept } from '#lib/demo/rezepte.ts';

	/*
	 * Kochmodus (E2c, eigene Idee): ganze Seite, ein Schritt groß lesbar, auch
	 * mit nassen Händen über große Knöpfe, Pfeiltasten oder Wischen. Zutaten für
	 * die gewählte Personenzahl zum Einblenden. Der Bildschirm bleibt an, wenn
	 * der Browser es kann (Screen Wake Lock); beim Verlassen der Seite gibt der
	 * Browser die Sperre frei, darum beim Zurückkommen neu anfordern.
	 */
	let {
		rezept,
		personen,
		fuer,
		offen = $bindable(false)
	}: { rezept: Rezept; personen: number; fuer?: string; offen?: boolean } = $props();

	let dialog = $state<HTMLDialogElement>();
	let schritt = $state(0);
	let zutatenOffen = $state(false);
	let wach = $state(false);
	let sperre: WakeLockSentinel | null = null;
	const n = $derived(rezept.zubereitung.length);

	async function wachHalten() {
		if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
		try {
			sperre = await navigator.wakeLock.request('screen');
			wach = true;
			sperre.addEventListener('release', () => (wach = false));
		} catch {
			wach = false;
		}
	}
	function freigeben() {
		void sperre?.release().catch(() => {});
		sperre = null;
		wach = false;
	}

	$effect(() => {
		if (!dialog) return;
		if (offen && !dialog.open) {
			schritt = 0;
			zutatenOffen = false;
			dialog.showModal();
			void wachHalten();
		} else if (!offen && dialog.open) dialog.close();
	});
	$effect(() => {
		if (!offen) return;
		const sichtbar = () => {
			if (document.visibilityState === 'visible' && !sperre) void wachHalten();
		};
		document.addEventListener('visibilitychange', sichtbar);
		return () => {
			document.removeEventListener('visibilitychange', sichtbar);
			freigeben();
		};
	});

	// Schritte gleiten in Wischrichtung herein; bei „weniger Bewegung“ nicht.
	const still =
		typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	let richtung = $state(1);
	function gehe(d: number) {
		richtung = d;
		schritt = Math.max(0, Math.min(n - 1, schritt + d));
	}
	function taste(e: KeyboardEvent) {
		if (e.key === 'ArrowRight') gehe(1);
		else if (e.key === 'ArrowLeft') gehe(-1);
	}
	let startX: number | null = null;
</script>

<dialog
	bind:this={dialog}
	class="koch"
	aria-label="Kochmodus: {rezept.name}"
	onclose={() => (offen = false)}
	onkeydown={taste}
>
	<header class="oben">
		<div class="titel">
			<strong>{rezept.name}</strong>
			<span class="leise"
				>für {fuer ?? `${personen} Personen`}{wach ? ' · Bildschirm bleibt an' : ''}</span
			>
		</div>
		<button
			type="button"
			class="knopf-klein"
			aria-expanded={zutatenOffen}
			onclick={() => (zutatenOffen = !zutatenOffen)}
			><Icon name="list-checks" groesse={18} /> Zutaten</button
		>
		<button
			type="button"
			class="rund"
			aria-label="Kochmodus schließen"
			onclick={() => (offen = false)}><Icon name="x" groesse={24} /></button
		>
	</header>

	{#if zutatenOffen}
		<ul class="zutaten" transition:slide={{ duration: still ? 0 : 220 }}>
			{#each rezept.zutaten as z, i (i)}
				<li><b>{rezeptMenge(z.menge * personen, z.einheit)}</b> {z.name}</li>
			{/each}
		</ul>
	{/if}

	<main
		class="mitte"
		role="presentation"
		onpointerdown={(e) => (startX = e.clientX)}
		onpointerup={(e) => {
			if (startX === null) return;
			const dx = e.clientX - startX;
			startX = null;
			if (Math.abs(dx) > 60) gehe(dx < 0 ? 1 : -1);
		}}
	>
		{#if n === 0}
			<p class="schritt">Für dieses Rezept sind noch keine Schritte eingetragen.</p>
		{:else}
			<p class="stand" aria-live="polite">Schritt {schritt + 1} von {n}</p>
			{#key schritt}
				<div class="buehne" in:fly={{ x: still ? 0 : 48 * richtung, duration: still ? 0 : 260 }}>
					<p class="schritt">{rezept.zubereitung[schritt]}</p>
					{#if rezept.tipp && schritt === n - 1}
						<p class="tipp"><Icon name="sparkles" groesse={18} /> {rezept.tipp}</p>
					{/if}
				</div>
			{/key}
		{/if}
	</main>

	<footer class="unten">
		<button type="button" class="gross" disabled={schritt === 0} onclick={() => gehe(-1)}
			><Icon name="chevron-left" groesse={24} /> Zurück</button
		>
		<div class="punkte" aria-hidden="true">
			{#each { length: n }, i (i)}<span class={{ an: i === schritt }}></span>{/each}
		</div>
		{#if schritt < n - 1}
			<button type="button" class="gross haupt" onclick={() => gehe(1)}
				>Weiter <Icon name="chevron-right" groesse={24} /></button
			>
		{:else}
			<button type="button" class="gross haupt" onclick={() => (offen = false)}
				><Icon name="check" groesse={24} /> Fertig</button
			>
		{/if}
	</footer>
</dialog>

<style>
	.koch {
		width: 100vw;
		max-width: 100vw;
		height: 100dvh;
		max-height: 100dvh;
		margin: 0;
		padding: 0;
		border: 0;
		background: var(--grund, var(--flaeche));
		color: var(--text);
		display: none;
	}
	.koch[open] {
		display: grid;
		grid-template-rows: auto auto 1fr auto;
		animation: koch-auf 0.25s ease both;
	}
	@keyframes koch-auf {
		from {
			opacity: 0;
		}
	}
	.buehne {
		display: grid;
		gap: var(--abstand-3);
	}
	.koch::backdrop {
		background: var(--grund, #fff);
	}
	.oben {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		padding: var(--abstand-3) var(--abstand-4);
		border-bottom: 1px solid var(--farbe-linie);
	}
	.titel {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	.titel strong {
		font-family: var(--schrift-anzeige);
		font-size: 20px;
		overflow-wrap: anywhere;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.zutaten {
		grid-row: 2;
		margin: 0;
		padding: var(--abstand-3) var(--abstand-4);
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
		gap: 4px var(--abstand-4);
		max-height: 35dvh;
		overflow: auto;
		background: var(--flaeche-zart, var(--akzent-hell));
		font-size: var(--text-h3);
	}
	.mitte {
		grid-row: 3;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: var(--abstand-3);
		width: min(860px, 100%);
		margin: 0 auto;
		padding: var(--abstand-5) var(--abstand-4);
		overflow: hidden auto;
		touch-action: pan-y;
	}
	.stand {
		margin: 0;
		color: var(--akzent);
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		font-size: var(--text-mittel);
	}
	.schritt {
		margin: 0;
		font-size: clamp(24px, 4.2vw, 38px);
		line-height: 1.35;
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.tipp {
		display: flex;
		gap: 8px;
		margin: 0;
		padding: var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		font-size: var(--text-h3);
	}
	.unten {
		grid-row: 4;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-4)
			calc(var(--abstand-3) + env(safe-area-inset-bottom, 0px));
		border-top: 1px solid var(--farbe-linie);
	}
	.punkte {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 6px;
		min-width: 0;
	}
	.punkte span {
		width: 8px;
		height: 8px;
		border-radius: var(--radius-pille);
		background: var(--farbe-linie);
		transition:
			width 0.25s ease,
			background-color 0.25s ease;
	}
	.punkte span.an {
		width: 22px;
		background: var(--akzent);
	}
	@media (prefers-reduced-motion: reduce) {
		.koch[open] {
			animation: none;
		}
		.punkte span {
			transition: none;
		}
	}
	.gross {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 56px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: 18px;
		font-weight: 700;
		cursor: pointer;
	}
	.gross.haupt {
		border-color: transparent;
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.gross:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.rund {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--text);
		cursor: pointer;
	}
	.rund:hover {
		background: var(--akzent-hell);
	}
	.knopf-klein {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 0 14px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
	}
	.knopf-klein[aria-expanded='true'] {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	@media (max-width: 479px) {
		.punkte {
			display: none;
		}
		.gross {
			flex: 1;
			justify-content: center;
		}
	}
</style>
