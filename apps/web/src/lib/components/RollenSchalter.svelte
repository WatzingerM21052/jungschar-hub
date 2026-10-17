<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ansichten, ansichtVon, konten, type Ansicht } from '#lib/demo/konten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Nur in der Testversion: zwischen den Kontoarten wechseln (Spez. §1.4).
	 * Im Echtbetrieb ergibt sich das Konto aus der Anmeldung. Ein Wechsel führt
	 * zur Startseite des neuen Kontos.
	 */
	let { dunkel = false }: { dunkel?: boolean } = $props();

	const uid = $props.id();
	const name = `rolle-${uid}`;

	const aktuell = $derived(ansichtVon(demo.rolle, demo.ichId));

	function wechseln(ansicht: Ansicht) {
		const konto = konten[ansicht];
		demo.rolle = konto.rolle;
		if (konto.person) demo.ichId = konto.person;
		goto(resolve(konto.start));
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

<style>
	.rollen {
		border: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	legend {
		padding: 0 0 6px;
		font-size: 12px;
		font-weight: 700;
		color: var(--text-leise);
	}
	.test {
		font-weight: 400;
	}
	label {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		padding: 6px 12px;
		border-radius: 14px;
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
		font-size: 13px;
	}
	/* Auf der dunklen Seitenleiste */
	.dunkel legend {
		color: #8fc3c7;
	}
	.dunkel label {
		background: transparent;
		border-color: rgba(255, 255, 255, 0.18);
		color: var(--navigation-text);
	}
	.dunkel .name {
		color: #8fc3c7;
	}
	.dunkel label.aktiv {
		background: var(--akzent-hell);
		border-color: var(--akzent-hell);
		color: var(--navigation);
	}
	.dunkel label.aktiv .name {
		color: var(--navigation);
	}
</style>
