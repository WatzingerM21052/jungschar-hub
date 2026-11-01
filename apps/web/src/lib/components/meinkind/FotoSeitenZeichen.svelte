<script lang="ts">
	/*
	 * Eine Seite beim Foto-Vergleich 14–17 als Bild (Design-Runde D2b): ein
	 * Kind (die Jugendlichen) oder zwei Erwachsene (die Eltern), daneben ein
	 * grüner Haken (ja), ein rotes Kreuz (nein) oder ein graues „?“ (noch
	 * nicht gewählt). Die Form trägt die Bedeutung, die Farbe hilft nur.
	 * Rein dekorativ: Die Bedeutung steht beim Aufrufer als Text.
	 */
	let { wer, stand }: { wer: 'kind' | 'eltern'; stand: 'ja' | 'nein' | 'offen' } = $props();

	const person = {
		// Kleine Person: kleinerer Kopf, schmalere Schultern als „person“ in Icon.svelte.
		kind: 'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM7 20a5 5 0 0 1 10 0',
		// Zwei Erwachsene wie „gruppen“ in Icon.svelte.
		eltern:
			'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6.5 6.5 0 0 1 3.5 6'
	};
	const zeichen = {
		ja: 'M5 12.5l4.5 4.5L19 7.5',
		nein: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
		offen: 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 18h.01'
	};
</script>

<span class="seite" data-wer={wer} data-stand={stand} aria-hidden="true">
	<svg
		width="20"
		height="20"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		<path d={person[wer]} />
	</svg>
	<svg
		class="zeichen"
		width="16"
		height="16"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="3"
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		<path d={zeichen[stand]} />
	</svg>
</span>

<style>
	.seite {
		display: inline-flex;
		align-items: center;
		gap: 1px;
		color: var(--text);
	}
	[data-stand='ja'] .zeichen {
		color: var(--erfolg);
	}
	[data-stand='nein'] .zeichen {
		color: var(--farbe-warnung);
	}
	[data-stand='offen'] .zeichen {
		color: var(--text-leise);
	}
</style>
