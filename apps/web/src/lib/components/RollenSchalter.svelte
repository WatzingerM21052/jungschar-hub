<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ansichten, ansichtVon, konten, type Ansicht } from '#lib/demo/konten.ts';
	import { abmelden, anmelden } from '#lib/demo/sitzung.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Nur in der Testversion: zwischen den Kontoarten wechseln (Spez. §1.4).
	 * Im Echtbetrieb ergibt sich das Konto aus der Anmeldung. Ein Wechsel führt
	 * zur Startseite des neuen Kontos.
	 */
	let { dunkel = false }: { dunkel?: boolean } = $props();

	const uid = $props.id();
	const name = `rolle-${uid}`;

	const aktuell = $derived(ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId));

	function wechseln(ansicht: Ansicht) {
		const konto = konten[ansicht];
		anmelden(ansicht);
		goto(resolve(konto.start));
	}

	async function raus() {
		// Erst navigieren, dann ausloggen: sonst rendert +layout.svelte kurz die
		// geschützte Seite im schmalen abgemeldeten Rahmen (F1, Review).
		await goto(resolve('/einloggen'));
		abmelden();
	}
</script>

<fieldset class="rollen" class:dunkel>
	<legend>Du siehst die App als <span class="test">(Testversion)</span></legend>
	{#each ansichten as ansicht (ansicht)}
		{@const konto = konten[ansicht]}
		<label class:aktiv={aktuell === ansicht}>
			<input
				type="radio"
				{name}
				value={ansicht}
				checked={aktuell === ansicht}
				onchange={() => wechseln(ansicht)}
			/>
			<span class="text">
				<span class="titel">{konto.titel}</span>
				<span class="name">{konto.name}{konto.zusatz ? ` · ${konto.zusatz}` : ''}</span>
			</span>
		</label>
	{/each}
</fieldset>
<button type="button" class="abmelden" class:dunkel onclick={raus}
	>{wortschatz.ausloggen.name}</button
>

<style>
	.rollen {
		border: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	legend {
		padding: 0 0 var(--abstand-1);
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--text-leise);
	}
	.test {
		font-weight: 400;
	}
	label {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: var(--abstand-1) var(--abstand-3);
		border-radius: var(--radius-mittel);
		border: 1.5px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text);
		cursor: pointer;
	}
	label.aktiv {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	input {
		accent-color: var(--akzent);
		margin: 0;
	}
	.text {
		display: flex;
		flex-direction: column;
		line-height: 1.25;
	}
	.titel {
		font-weight: 700;
		font-size: 14px;
	}
	.name {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	/* Auf der dunklen Seitenleiste */
	.dunkel legend {
		color: var(--navigation-leise);
	}
	.dunkel label {
		background: transparent;
		border-color: rgba(255, 255, 255, 0.18);
		color: var(--navigation-text);
	}
	.dunkel .name {
		color: var(--navigation-leise);
	}
	.dunkel label.aktiv {
		background: var(--akzent-hell);
		border-color: var(--akzent-hell);
		color: var(--navigation);
	}
	.dunkel label.aktiv .name {
		color: var(--navigation);
	}
	.abmelden {
		margin-top: var(--abstand-2);
		width: 100%;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: none;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--text-leise);
		font-weight: 600;
		font-size: 14px;
		text-align: left;
		cursor: pointer;
	}
	.abmelden:hover {
		background: var(--farbe-linie);
	}
	.abmelden.dunkel {
		color: var(--navigation-text);
	}
	.abmelden.dunkel:hover {
		background: rgba(255, 255, 255, 0.08);
	}
</style>
