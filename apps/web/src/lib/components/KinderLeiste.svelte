<script lang="ts">
	import KindMarke from './KindMarke.svelte';
	import { familie, gruppenText } from '#lib/demo/familie.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Kinder der Familie (Spez. §2): „Alle Kinder“ oder ein Kind. Der Filter
	 * gilt für Startseite und Kalender und bleibt beim Seitenwechsel erhalten.
	 */
	const uid = $props.id();
	const name = `kind-${uid}`;
</script>

<div class="leiste" role="radiogroup" aria-label="Kinder der Familie">
	<label class:aktiv={demo.kind === null}>
		<input
			type="radio"
			{name}
			value=""
			checked={demo.kind === null}
			onchange={() => (demo.kind = null)}
		/>
		Alle Kinder
	</label>
	{#each familie.kinder as kind (kind.id)}
		<label class:aktiv={demo.kind === kind.id}>
			<input
				type="radio"
				{name}
				value={kind.id}
				checked={demo.kind === kind.id}
				onchange={() => (demo.kind = kind.id)}
			/>
			<KindMarke {kind} />
			<span>{kind.vorname} <span class="gruppen">· {gruppenText(kind)}</span></span>
		</label>
	{/each}
</div>

<style>
	.leiste {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	label {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 14px 0 10px;
		border-radius: var(--radius-pille);
		border: 1.5px solid var(--farbe-linie);
		background: var(--flaeche);
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
	}
	label:first-child {
		padding-left: 14px;
	}
	label.aktiv {
		border-color: var(--navigation);
		box-shadow: inset 0 0 0 1px var(--navigation);
	}
	/* Radio-Kreis unsichtbar, die ganze Pille ist das Ziel; Fokus zeigt die Pille. */
	input {
		position: absolute;
		opacity: 0;
		width: 1px;
		height: 1px;
	}
	label:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.gruppen {
		font-weight: 400;
		color: var(--text-leise);
	}
</style>
