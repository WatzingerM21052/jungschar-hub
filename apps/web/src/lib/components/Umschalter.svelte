<script lang="ts" generics="T extends string">
	let {
		optionen,
		wert = $bindable(),
		bezeichnung,
		id,
		beschrieben,
		ungueltig = false
	}: {
		/** `abgesetzt`: mit Trennstrich davor, z. B. „Hinweise“ in den Anfragen (Rework P12c). */
		optionen: { id: T; label: string; abgesetzt?: boolean }[];
		wert: T;
		bezeichnung: string;
		id?: string;
		/** id eines Hilfe- oder Fehlertexts (aria-describedby). */
		beschrieben?: string;
		ungueltig?: boolean;
	} = $props();

	// Eigener Gruppenname je Umschalter, damit gleich benannte Umschalter
	// (z. B. in Seitenleiste und Seite) sich nicht gegenseitig abwählen.
	const uid = $props.id();
	const name = `umschalter-${uid}`;

	/*
	 * Schmal (z. B. vier Reiter bei 390 px) passt die Reihe nicht in die Breite:
	 * Sie scrollt dann waagrecht, statt abgeschnitten zu werden (Brief §8), und
	 * der gewählte Reiter rückt ins Bild.
	 */
	let reihe = $state<HTMLDivElement>();
	$effect(() => {
		void wert;
		const aktiv = reihe?.querySelector<HTMLElement>('label.aktiv');
		if (!reihe || !aktiv || reihe.scrollWidth <= reihe.clientWidth) return;
		const links = aktiv.offsetLeft - reihe.offsetLeft;
		if (links < reihe.scrollLeft) reihe.scrollLeft = links - 4;
		else if (links + aktiv.offsetWidth > reihe.scrollLeft + reihe.clientWidth)
			reihe.scrollLeft = links + aktiv.offsetWidth - reihe.clientWidth + 4;
	});
</script>

<!-- Segment-Umschalter als echte Radio-Gruppe (Tastatur: Pfeiltasten). -->
<div
	bind:this={reihe}
	{id}
	class="umschalter"
	role="radiogroup"
	aria-label={bezeichnung}
	aria-describedby={beschrieben}
	aria-invalid={ungueltig ? 'true' : undefined}
>
	{#each optionen as option (option.id)}
		<label class:aktiv={wert === option.id} class:abgesetzt={option.abgesetzt}>
			<input type="radio" {name} value={option.id} bind:group={wert} />
			{option.label}
		</label>
	{/each}
</div>

<style>
	.umschalter {
		display: inline-flex;
		max-width: 100%;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scrollbar-width: none;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		padding: var(--abstand-1);
		gap: 2px;
	}
	label {
		position: relative;
		display: flex;
		align-items: center;
		/* Trefferfläche mindestens 44 px (STAND §0, Rework P1). */
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-pille);
		font-weight: 700;
		font-size: 14px;
		color: var(--text-leise);
		cursor: pointer;
		white-space: nowrap;
		flex-shrink: 0;
	}
	/* Abgesetzte Option: Abstand und ein senkrechter Strich davor (nur Form, kein Status). */
	label.abgesetzt {
		margin-left: calc(var(--abstand-2) + 1px);
	}
	label.abgesetzt::before {
		content: '';
		position: absolute;
		left: calc(-1 * var(--abstand-1) - 2px);
		top: 25%;
		bottom: 25%;
		width: 1px;
		background: var(--farbe-linie);
	}
	label.aktiv {
		background: var(--navigation);
		color: var(--akzent-text);
	}
	input {
		position: absolute;
		opacity: 0;
		inset: 0;
		margin: 0;
		cursor: pointer;
	}
	label:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		/* Innerhalb des Rands, sonst schneidet die scrollbare Reihe den Ring ab. */
		outline-offset: 1px;
	}
</style>
