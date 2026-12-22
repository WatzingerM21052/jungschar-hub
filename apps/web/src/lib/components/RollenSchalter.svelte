<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ansichten, ansichtVon, konten, type Ansicht } from '#lib/demo/konten.ts';
	import { anmelden } from '#lib/demo/sitzung.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Nur in der Testversion: zwischen den Kontoarten wechseln (Spez. §1.4).
	 * Im Echtbetrieb ergibt sich das Konto aus der Anmeldung. Ein Wechsel führt
	 * zur Startseite des neuen Kontos. Seit Rework P4 steht er nur noch im Dialog
	 * „Ansicht wechseln“ des Profilmenüs; das Ausloggen sitzt im Profilmenü.
	 */
	let { ongewechselt }: { ongewechselt?: () => void } = $props();

	const uid = $props.id();
	const name = `rolle-${uid}`;

	const aktuell = $derived(ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId));

	function wechseln(ansicht: Ansicht) {
		const konto = konten[ansicht];
		anmelden(ansicht);
		ongewechselt?.();
		goto(resolve(konto.start));
	}
</script>

<fieldset class="rollen">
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
		font-size: var(--text-mittel);
	}
	.name {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
</style>
