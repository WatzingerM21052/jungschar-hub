<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { kopieren } from '#lib/kopieren.ts';
	import { teilen, teilenMenue } from '#lib/teilen.ts';

	/*
	 * Aktion oder Termin weiterschicken: am Handy über das Teilen-Menü, sonst
	 * steht der Text zum Kopieren da. Die App selbst verschickt nichts.
	 */
	let { text, class: klasse }: { text: string; class?: string } = $props();
	const uid = $props.id();
	let offen = $state(false);
	async function klick() {
		if (!teilenMenue() || !(await teilen(text))) offen = true;
	}
</script>

<Knopf class={klasse} aria-label="Teilen" title="Teilen" onclick={klick}
	><Icon name="share" groesse={18} /><span class="knopf-text">Teilen</span></Knopf
>
<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="share"
	titel="Weiterschicken"
	erklaerung="Kopieren und zum Beispiel in WhatsApp oder ein E-Mail einfügen."
	abbrechenText="Schließen"
	bestaetigenText="Text kopieren"
	absenden={async () => ((await kopieren(text, 'Text kopiert.')) ? undefined : false)}
>
	<label class="unsichtbar" for="teilen-{uid}">Text zum Weiterschicken</label>
	<textarea
		id="teilen-{uid}"
		readonly
		rows={text.split('\n').length + 1}
		value={text}
		onfocus={(e) => e.currentTarget.select()}></textarea>
</Bestaetigung>

<style>
	textarea {
		display: block;
		width: 100%;
		box-sizing: border-box;
		padding: var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
		color: var(--text);
		font: inherit;
		line-height: 1.5;
		overflow-wrap: anywhere;
		/* So hoch wie der Text, auch wenn Zeilen umbrechen. */
		field-sizing: content;
		resize: none;
	}
	textarea:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
