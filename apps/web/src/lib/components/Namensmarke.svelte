<script lang="ts">
	import MarkenKreis from './MarkenKreis.svelte';

	/*
	 * Namensmarke (D1, Spez. §2.3): Kreis mit Anfangsbuchstaben und Vorname,
	 * statt Namenslisten mit Beistrichen. Mehrere Marken reiht der Aufrufer mit
	 * `flex-wrap`. Ohne sichtbaren Namen bleibt er für Screenreader.
	 *
	 * `foto` ist für D5 vorbereitet und wird in D1 nirgends gesetzt. Ob ein Foto
	 * erscheinen darf, prüft der Aufrufer mit der Einwilligung (Prüfliste F5).
	 */
	let {
		vorname,
		farbe = 'var(--akzent)',
		groesse = 28,
		mitName = true,
		foto
	}: {
		vorname: string;
		/** Dunkel genug für weiße Schrift (≥ 4,5:1), Standard Petrol. */
		farbe?: string;
		groesse?: number;
		mitName?: boolean;
		foto?: string;
	} = $props();

	const zeichen = $derived((Array.from(vorname.trim())[0] ?? '').toUpperCase());
</script>

<span class="namensmarke">
	<MarkenKreis {zeichen} {farbe} {groesse} {foto} aria-hidden="true" />
	{#if mitName}<span class="name">{vorname}</span>{:else}<span class="unsichtbar">{vorname}</span
		>{/if}
</span>

<style>
	.namensmarke {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.name {
		font-weight: 700;
		font-size: 14px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
