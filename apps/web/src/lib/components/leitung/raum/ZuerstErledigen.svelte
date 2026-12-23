<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import AufgabeZeile from './AufgabeZeile.svelte';
	import Karte from './Karte.svelte';
	import Symbol from './Symbol.svelte';
	import type { EinzelAufgabe } from '#lib/demo/aufgabenJetzt.svelte.ts';
	import { AUFGABEN_BEREICHE, zaehler } from '#lib/demo/leitungsraum.svelte.ts';

	/*
	 * „Zuerst erledigen“: höchstens zwei dringende Sachen einzeln, der Rest
	 * gezählt je Bereich. Dringendes, das oben keinen Platz hat, zählt unten
	 * mit, darum ergeben Zeilen und Zahlen zusammen immer alle Aufgaben.
	 */
	let { aufgaben }: { aufgaben: EinzelAufgabe[] } = $props();

	const oben = $derived(aufgaben.filter((a) => a.dringend).slice(0, 2));
	const rest = $derived(aufgaben.filter((a) => !oben.includes(a)));
	const bereiche = $derived(
		AUFGABEN_BEREICHE.map((b) => {
			const liste = rest.filter((a) => a.bereich === b.id);
			const titel = [...new Set(liste.map((a) => a.titel))];
			return {
				...b,
				zahl: liste.length,
				unter: titel.length > 2 ? `${titel[0]} und ${titel.length - 1} weitere` : titel.join(' · ')
			};
		}).filter((b) => b.zahl > 0)
	);
</script>

<Karte
	titel="Zuerst erledigen"
	weg={aufgaben.length > 0
		? {
				text: aufgaben.length === 1 ? 'Zur Aufgabe' : `Alle ${zaehler(aufgaben.length)} Aufgaben`,
				pfad: '/leitung/aufgaben'
			}
		: undefined}
>
	{#if aufgaben.length === 0}
		<p class="fertig" role="status">
			<span class="haken"><Icon name="check" groesse={24} /></span>
			<span><strong>Alles erledigt</strong>Gerade wartet nichts auf dich.</span>
		</p>
	{:else}
		{#if oben.length > 0}
			<ul class="dringend">
				{#each oben as a (a.id)}<li><AufgabeZeile aufgabe={a} /></li>{/each}
			</ul>
		{/if}
		{#if bereiche.length > 0}
			<ul class="bereiche">
				{#each bereiche as b (b.id)}
					<li>
						<a href={resolve(`/leitung/aufgaben?bereich=${b.id}` as '/')}>
							<Symbol icon={b.icon} ton={b.ton} />
							<span class="text"
								><strong>{b.titel}</strong><span class="unter">{b.unter}</span></span
							>
							<span class="zahl"
								>{zaehler(b.zahl)}<span class="unsichtbar"
									>{b.zahl === 1 ? ' Aufgabe' : ' Aufgaben'}</span
								></span
							>
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	{/if}
</Karte>

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-2);
	}
	.dringend + .bereiche {
		margin-top: var(--abstand-2);
	}
	.bereiche {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.bereiche a {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		box-sizing: border-box;
		height: 100%;
		min-height: 54px;
		padding: var(--abstand-2);
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
		color: var(--text);
		text-decoration: none;
	}
	.bereiche a:hover {
		background: var(--akzent-hell);
	}
	.text {
		flex: 1;
		min-width: 0;
	}
	strong {
		display: block;
		font-size: var(--text-mittel);
		line-height: 1.25;
		hyphens: auto;
		overflow-wrap: break-word;
	}
	/* Schmal genügen Bereich und Zahl; die Einzelheiten stehen auf der Aufgaben-Seite. */
	.unter {
		display: none;
		font-size: var(--text-klein);
		line-height: 1.35;
		color: var(--text-leise);
	}
	.zahl {
		min-width: 18px;
		padding-right: var(--abstand-1);
		text-align: center;
		font-weight: 700;
		font-size: var(--text-lesen);
		color: var(--text-stark);
		font-variant-numeric: tabular-nums;
	}
	/* Schmal: ungerade Anzahl ohne Loch, Symbole etwas kleiner für lange Wörter. */
	@container (max-width: 519px) {
		.bereiche li:last-child:nth-child(odd) {
			grid-column: 1 / -1;
		}
		.bereiche a {
			gap: 6px;
		}
		.bereiche :global(.symbol) {
			width: 32px;
			height: 32px;
		}
		.zahl {
			padding-right: 0;
		}
	}
	@container (max-width: 270px) {
		.bereiche {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@container (min-width: 520px) {
		.dringend {
			grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
		}
		.bereiche a {
			gap: var(--abstand-3);
			background: none;
		}
		.unter {
			display: block;
		}
		strong {
			font-size: var(--text-lesen);
		}
	}
	.fertig {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.fertig strong {
		color: var(--text);
	}
	.haken {
		flex: none;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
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
