<script lang="ts" module>
	/**
	 * Vergleich bei 14–17: was die Jugendlichen (`kind`) und die Eltern
	 * gewählt haben und ob die Zustimmung damit gilt. `text` ist der volle
	 * Satz für Screenreader; sichtbar sind die Zeichen und die Farbe.
	 */
	export type FotoVergleich = {
		kind: 'ja' | 'nein' | 'offen';
		eltern: 'ja' | 'nein' | 'offen';
		gilt: boolean;
		text: string;
	};
</script>

<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import FotoSeitenZeichen from '#lib/components/meinkind/FotoSeitenZeichen.svelte';
	import { FOTO_ANMERKUNG_MAX } from '#lib/verwaltung/fotos.ts';
	import { FOTO_ZUSTIMMUNG, fotoZustimmungSatz } from '#lib/verwaltung/fotoZustimmung.ts';

	/*
	 * Die Foto-Zustimmung zum Wählen (seit 20.12.2026 eine Zustimmung statt
	 * sieben Punkten): oben, wofür sie gilt (derselbe Text wie im Elternbrief,
	 * `FOTO_ZUSTIMMUNG`), darunter ein Schalter und bei Zustimmung ein Feld
	 * für eine freiwillige Anmerkung. Gespeichert wird beim Aufrufer.
	 * Genutzt im Foto-Dialog und (ohne Schalter) im Papier-Formular.
	 */
	let {
		zugestimmt = $bindable(false),
		anmerkung = $bindable(''),
		wer,
		vorname,
		vergleich,
		mitSchalter = true
	}: {
		zugestimmt?: boolean;
		anmerkung?: string;
		/** Wer zustimmt: die Eltern oder das Kind selbst (Ich-Form). */
		wer: 'eltern' | 'selbst';
		vorname: string;
		/** Bei 14–17: beide Seiten als Zeichen unter dem Schalter. */
		vergleich?: FotoVergleich;
		/** Papier-Formular: Die Zustimmung steht schon auf dem Papier, nur die Anmerkung. */
		mitSchalter?: boolean;
	} = $props();

	const uid = $props.id();
	const zeigeAnmerkung = $derived(!mitSchalter || zugestimmt);
</script>

<div class="wahl">
	<section class="umfang" aria-labelledby="{uid}-umfang">
		<p class="einleitung" id="{uid}-umfang">{FOTO_ZUSTIMMUNG.einleitung}</p>
		<ul class="orte">
			{#each FOTO_ZUSTIMMUNG.umfang as u (u)}
				<li><Icon name="check" groesse={15} />{u}</li>
			{/each}
		</ul>
		<details class="versprechen">
			<summary><Icon name="chevron-right" groesse={15} />So gehen wir mit Fotos um</summary>
			<ul>
				{#each FOTO_ZUSTIMMUNG.versprechen as v (v)}<li>{v}</li>{/each}
			</ul>
		</details>
	</section>

	{#if mitSchalter}
		<div
			class="zustimmung"
			data-ton={vergleich
				? vergleich.gilt
					? 'gilt'
					: zugestimmt
						? 'gilt-nicht'
						: undefined
				: undefined}
		>
			<Schalter
				id="{uid}-ja"
				label={fotoZustimmungSatz(wer, vorname)}
				beschriebenVon={vergleich ? `${uid}-gilt` : undefined}
				bind:an={zugestimmt}
			/>
			{#if vergleich}
				<p class="vergleich" id="{uid}-gilt">
					<FotoSeitenZeichen wer="kind" stand={vergleich.kind} />
					<FotoSeitenZeichen wer="eltern" stand={vergleich.eltern} />
					<span class="gilt-text" aria-hidden="true"
						>{vergleich.gilt ? 'Gilt' : 'Gilt erst, wenn beide zustimmen'}</span
					>
					<span class="unsichtbar">{vergleich.text}</span>
				</p>
			{/if}
		</div>
	{/if}

	{#if zeigeAnmerkung}
		<div class="anmerkung">
			<label for="{uid}-anmerkung">{FOTO_ZUSTIMMUNG.anmerkung}</label>
			<textarea
				id="{uid}-anmerkung"
				rows="2"
				maxlength={FOTO_ANMERKUNG_MAX}
				placeholder="z. B. bitte nur Gruppenfotos"
				aria-describedby="{uid}-rest"
				bind:value={anmerkung}></textarea>
			<span class="rest" id="{uid}-rest">{`${anmerkung.length} / ${FOTO_ANMERKUNG_MAX}`}</span>
		</div>
	{/if}
</div>

<style>
	.wahl {
		display: grid;
		gap: var(--abstand-3);
		min-width: 0;
		color: var(--text);
	}
	.umfang {
		padding: var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche-zart);
	}
	.einleitung {
		margin: 0 0 var(--abstand-2);
		font-weight: 700;
	}
	.orte {
		display: grid;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.orte li {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 8px;
		align-items: start;
		font-size: var(--text-klein);
	}
	.orte :global(svg) {
		margin-top: 2px;
		color: var(--erfolg);
	}
	.versprechen {
		margin-top: var(--abstand-2);
		font-size: var(--text-klein);
	}
	.versprechen summary {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 32px;
		color: var(--akzent);
		font-weight: 700;
		cursor: pointer;
		list-style: none;
	}
	.versprechen summary::-webkit-details-marker {
		display: none;
	}
	.versprechen summary :global(svg) {
		transition: rotate 160ms ease;
	}
	.versprechen[open] summary :global(svg) {
		rotate: 90deg;
	}
	.versprechen ul {
		display: grid;
		gap: 4px;
		margin: 4px 0 0;
		padding-left: 1.2em;
		color: var(--text-leise);
	}
	.zustimmung {
		padding: 0 var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
	}
	.zustimmung :global(.schalter-zeile) {
		border-top: 0;
	}
	.zustimmung[data-ton='gilt'] {
		border-color: var(--erfolg-rand);
		background: var(--erfolg-flaeche);
	}
	.zustimmung[data-ton='gilt-nicht'] {
		border-color: var(--warnung-rand);
		background: var(--warnung-flaeche);
	}
	.vergleich {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: -6px 0 var(--abstand-2);
	}
	.gilt-text {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	.anmerkung {
		display: grid;
		gap: 4px;
	}
	.anmerkung label {
		font-weight: 700;
	}
	textarea {
		width: 100%;
		min-height: 64px;
		padding: 10px 12px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-klein);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		resize: vertical;
		field-sizing: content;
	}
	textarea:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.rest {
		justify-self: end;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	@media (prefers-reduced-motion: reduce) {
		.versprechen summary :global(svg) {
			transition: none;
		}
	}
</style>
