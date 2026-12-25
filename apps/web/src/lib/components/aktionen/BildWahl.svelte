<script lang="ts">
	import { asset } from '$app/paths';
	import { aktionsBild, aktionsMotive, type AktionsMotiv } from '#lib/bilder.ts';
	import Icon from '#lib/components/Icon.svelte';

	/*
	 * Titelbild einer Aktion als kleine Vorschauen. Echte Radios liegen
	 * unsichtbar über den Bildern, also Pfeiltasten wie bei jeder Radiogruppe.
	 */
	let { wert = $bindable() }: { wert: AktionsMotiv } = $props();
	const uid = $props.id();
</script>

<div class="rahmen-breite">
	<div class="bilder" role="radiogroup" aria-label="Titelbild">
		{#each aktionsMotive as m (m.id)}
			<label class="bild">
				<input type="radio" name="bild-{uid}" value={m.id} bind:group={wert} />
				<span class="rahmen">
					<img src={asset(aktionsBild(m.id))} alt="" width="600" height="400" loading="lazy" />
					<span class="haken" aria-hidden="true"><Icon name="check" groesse={14} /></span>
				</span>
				<span class="name">{m.name}</span>
			</label>
		{/each}
	</div>
</div>

<style>
	.bilder {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--abstand-3) var(--abstand-2);
	}
	/* Acht Bilder: zwei volle Reihen, am schmalen Handy vier. */
	.rahmen-breite {
		container-type: inline-size;
	}
	@container (min-width: 320px) {
		.bilder {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
	.bild {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
		font-size: var(--text-klein);
		cursor: pointer;
	}
	input {
		position: absolute;
		inset: 0;
		z-index: 1;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.rahmen {
		position: relative;
		display: block;
		overflow: hidden;
		border-radius: var(--radius-mittel);
		box-shadow: 0 0 0 1px var(--farbe-linie);
	}
	img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 3 / 2;
		object-fit: cover;
	}
	.haken {
		position: absolute;
		top: 6px;
		right: 6px;
		display: none;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: var(--akzent);
		color: var(--flaeche);
	}
	.name {
		text-align: center;
	}
	.bild:hover .rahmen {
		box-shadow: 0 0 0 2px var(--text-leise);
	}
	input:checked + .rahmen {
		box-shadow: 0 0 0 3px var(--akzent);
	}
	input:checked + .rahmen .haken {
		display: grid;
	}
	input:checked ~ .name {
		font-weight: 700;
	}
	input:focus-visible + .rahmen {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 4px;
	}
</style>
