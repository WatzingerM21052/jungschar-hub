<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { gruppenMarke } from '#lib/demo/gruppenNamen.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';

	/* Kommende Termine mit Datum als Blickfang; ein Tipp öffnet das Detail. */
	let {
		termine,
		heute,
		onoeffnen
	}: {
		termine: KalenderTermin[];
		heute: string;
		onoeffnen: (t: KalenderTermin) => void;
	} = $props();

	const wochentag = new Intl.DateTimeFormat('de-AT', { weekday: 'short' });
	const monat = new Intl.DateTimeFormat('de-AT', { month: 'short' });
	/** Diese Woche zählt der Wochentag, danach der Monat. */
	const ueber = (t: KalenderTermin) => {
		const tag = t.start.slice(0, 10);
		if (tag === heute) return 'heute';
		const tage = (Date.parse(tag) - Date.parse(heute)) / 86_400_000;
		return (tage < 7 ? wochentag : monat).format(new Date(t.start));
	};
	const unter = (t: KalenderTermin) =>
		[
			formatUhrzeit(t.start),
			t.ort,
			t.titel.includes(gruppenMarke(t.gruppe).replace('Gruppe ', '')) ? '' : gruppenMarke(t.gruppe)
		]
			.filter(Boolean)
			.join(' · ');
</script>

<ul>
	{#each termine as t (t.id)}
		<li>
			<button type="button" aria-haspopup="dialog" onclick={() => onoeffnen(t)}>
				<span class="datum" aria-hidden="true">
					<span>{ueber(t)}</span><strong>{Number(t.start.slice(8, 10))}</strong>
				</span>
				<span class="text">
					<strong>{t.titel}</strong>
					<span><span class="unsichtbar">{formatTag(t.start)}, </span>{unter(t)}</span>
				</span>
				<Icon name="chevron-right" groesse={18} />
			</button>
		</li>
	{/each}
</ul>

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	button {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		width: 100%;
		min-height: 60px;
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-2) 0;
		border: 0;
		border-radius: var(--radius-mittel);
		background: none;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	button:hover {
		background: var(--akzent-hell);
	}
	.datum {
		flex: none;
		width: 48px;
		text-align: center;
		font-size: var(--text-etikett);
		line-height: 1.2;
		color: var(--text-leise);
	}
	.datum strong {
		display: block;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
		line-height: 1.05;
		color: var(--text);
	}
	.text {
		flex: 1;
		min-width: 0;
		font-size: var(--text-klein);
		line-height: 1.35;
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.text strong {
		display: block;
		font-size: var(--text-lesen);
		line-height: 1.3;
		color: var(--text);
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
