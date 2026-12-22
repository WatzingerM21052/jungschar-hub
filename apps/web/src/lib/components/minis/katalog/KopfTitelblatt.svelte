<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import type { Zeit } from '#lib/minis/kirchenjahr.ts';
	import { farbStil } from './farben.ts';
	import type { Kennzahl } from './kennzahl.ts';
	import { motive } from './motive.ts';
	import Signet from './Signet.svelte';
	import { ausgabeJahr, ausgabeZeitraum } from './text.ts';

	/*
	 * Kopf B „Titelblatt mit Kennzahlen“ (User 5.12., Entwurf
	 * NGg1SZgUUqWHuLPANVHuPg, wählbar seit 6.12.): links das Titelblatt in der
	 * Farbe der leitenden Zeit mit Motiv und Gruß, rechts drei Kennzahlen
	 * (diese Woche, noch zu besetzen, wer war da). Die Werkzeuge stehen als
	 * schlanke Leiste darüber (MinisKatalog).
	 */
	let {
		titel,
		beginn,
		ende,
		anzahl,
		zeit,
		gruss,
		entwurf = false,
		titelId,
		kennzahlen
	}: {
		titel: string;
		beginn: string;
		ende: string;
		anzahl: number;
		zeit: Zeit;
		gruss?: string;
		entwurf?: boolean;
		titelId: string;
		kennzahlen: Kennzahl[];
	} = $props();

	const Motiv = $derived(motive[zeit]);
	const icon = { gut: 'circle-check', offen: 'circle-alert', still: 'calendar-days' } as const;
</script>

<header class="titelblatt" class:entwurf style={farbStil(zeit)}>
	<div class="blatt">
		<div class="ueber">
			<Signet />
			<span>Minis-Plan {ausgabeJahr(beginn, ende)}</span>
			{#if entwurf}<span class="entwurf-marke">Entwurf</span>{/if}
		</div>
		<h2 class="titel" id={titelId}>{titel}</h2>
		<p class="zeitraum">{ausgabeZeitraum(beginn, ende, anzahl)}</p>
		{#if gruss}<p class="gruss"><Icon name="sparkles" groesse={16} />{gruss}</p>{/if}
		<div class="motiv" aria-hidden="true"><Motiv /></div>
	</div>
	{#if kennzahlen.length}
		<ul class="kennzahlen">
			{#each kennzahlen as k (k.id)}
				<li class="kennzahl ton-{k.ton ?? 'still'}">
					<span class="etikett">{k.etikett}</span>
					<strong><Icon name={icon[k.ton ?? 'still']} groesse={16} />{k.wert}</strong>
					{#if k.unter}<span class="unter">{k.unter}</span>{/if}
					{#if k.sprung}
						<button type="button" class="sprung" onclick={k.sprung.aktion}
							>{k.sprung.text}<Icon name="arrow-down" groesse={16} /></button
						>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</header>

<style>
	.titelblatt {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(220px, 300px);
		border-bottom: 1px solid var(--farbe-linie);
	}
	.blatt {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
		min-height: 170px;
		padding: var(--abstand-5) 140px var(--abstand-5) var(--abstand-5);
		background: linear-gradient(120deg, var(--l-flaeche), var(--l-verlauf));
		color: var(--l-text);
	}
	.entwurf .blatt {
		background:
			repeating-linear-gradient(
				-45deg,
				transparent 0 10px,
				color-mix(in srgb, var(--l-text) 14%, transparent) 10px 14px
			),
			linear-gradient(120deg, var(--l-flaeche), var(--l-verlauf));
	}
	.ueber {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		opacity: 0.9;
	}
	.entwurf-marke {
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--l-text) 18%, transparent);
		letter-spacing: 0.04em;
	}
	.titel {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(28px, 4vw, 38px);
		line-height: 1.05;
		overflow-wrap: anywhere;
	}
	.zeitraum {
		margin: 0;
		font-size: var(--text-lesen);
		opacity: 0.92;
	}
	.gruss {
		margin: 6px 0 0;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 7px 12px;
		border-radius: 12px;
		background: color-mix(in srgb, var(--l-text) 14%, transparent);
		font-size: var(--text-mittel);
	}
	.motiv {
		position: absolute;
		right: var(--abstand-5);
		bottom: var(--abstand-3);
		width: 104px;
		display: flex;
	}
	.kennzahlen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		background: var(--flaeche);
	}
	.kennzahl {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: flex-start;
		gap: 2px;
		padding: var(--abstand-3) var(--abstand-4);
	}
	.kennzahl + .kennzahl {
		border-top: 1px solid var(--farbe-linie);
	}
	.etikett {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.12em;
		color: var(--text-leise);
		text-transform: uppercase;
	}
	.kennzahl strong {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-size: var(--text-lesen);
	}
	.unter {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.ton-offen {
		background: var(--hinweis-flaeche);
	}
	.ton-offen .etikett,
	.ton-offen strong {
		color: var(--hinweis-text);
	}
	.ton-gut strong {
		color: var(--erfolg);
	}
	.sprung {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 0;
		border: none;
		background: none;
		color: var(--akzent);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
	}
	.sprung:hover {
		text-decoration: underline;
	}
	.sprung:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
		border-radius: 4px;
	}
	@media (max-width: 719px) {
		.titelblatt {
			grid-template-columns: minmax(0, 1fr);
		}
		.blatt {
			min-height: 0;
			padding: var(--abstand-4) 96px var(--abstand-4) var(--abstand-4);
		}
		.motiv {
			width: 72px;
			right: var(--abstand-3);
		}
		.kennzahl {
			padding: var(--abstand-2) var(--abstand-4);
		}
	}
</style>
