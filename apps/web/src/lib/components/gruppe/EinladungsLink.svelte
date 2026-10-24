<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Knopf from '#lib/components/Knopf.svelte';
	import { kopieren } from '#lib/kopieren.ts';
	import { gueltigBis } from '#lib/verwaltung/gruppen.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Persönlicher Einladungs-Link für die Eltern (Spez. §4.1 Weg 1). Nur
	 * simuliert: Es gibt keine Seite dahinter und nichts wird verschickt. Der
	 * Link steht in einem schreibgeschützten Feld, damit man ihn auch ohne
	 * Zwischenablage markieren kann.
	 */
	let {
		code,
		erstellt,
		label = 'Einladungs-Link für die Eltern'
	}: { code: string; erstellt: string; label?: string } = $props();

	const uid = $props.id();
	// `resolve()` statt der (in dieser Kit-Version nicht mehr aus `$app/paths`
	// exportierten) `base`: stellt den Link auch mit Projektseiten-Präfix richtig.
	const link = $derived(`${page.url.origin}${resolve(`/einladung/${code}` as '/')}`);
</script>

<div class="einladung">
	<label for="link-{uid}">{label}</label>
	<div class="zeile">
		<input
			id="link-{uid}"
			type="text"
			readonly
			value={link}
			onfocus={(e) => e.currentTarget.select()}
			aria-describedby="link-{uid}-hilfe"
		/>
		<Knopf onclick={() => kopieren(link, 'Link kopiert.')}>Link kopieren</Knopf>
	</div>
	<p class="hilfe" id="link-{uid}-hilfe">
		Gültig bis {datumText(gueltigBis(erstellt))}. In der Testversion wird nichts verschickt.
	</p>
</div>

<style>
	.einladung {
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}
	label {
		font-weight: 700;
		font-size: 14px;
	}
	.zeile {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	input {
		flex: 1 1 220px;
		min-width: 0;
		min-height: 46px;
		padding: 10px 12px;
		border: 1.5px dashed var(--farbe-linie);
		border-radius: 14px;
		background: var(--hintergrund);
		color: var(--text);
		font: inherit;
		font-size: 14px;
	}
	input:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.hilfe {
		margin: 0;
		font-size: 13px;
		color: var(--text-leise);
	}
</style>
