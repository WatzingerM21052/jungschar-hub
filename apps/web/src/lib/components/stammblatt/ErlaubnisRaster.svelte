<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import type { ErlaubnisId, Kind } from '#lib/verwaltung/modell.ts';
	import { erlaubnisKatalog, vorschlagFuer } from '#lib/verwaltung/stammblatt.ts';
	import { erlaubnisSatz } from '#lib/wortschatz.ts';

	/*
	 * Erlaubnisse als Symbol-Raster (Entwurf C): in zwei Sekunden erfasst.
	 * Der Text „Rad: nein“ steht für Screenreader im Namen, Symbole sind stumm.
	 * Design-Runde B2: Jede Kachel ist antippbar und erklärt die Erlaubnis in
	 * einem ganzen Satz mit dem Vornamen. Ja/Nein ändern bleibt beim Knopf
	 * „Bearbeiten“ bzw. „Vorschlag machen“.
	 */
	let { kind }: { kind: Kind } = $props();

	type Stand = 'ja' | 'nein' | 'offen';
	const karten = $derived(
		erlaubnisKatalog.map((e) => {
			const wert = kind.erlaubnisse[e.id];
			return {
				...e,
				stand: (wert === true ? 'ja' : wert === false ? 'nein' : 'offen') as Stand,
				vorschlag: vorschlagFuer(kind, { bereich: 'erlaubnis', erlaubnis: e.id })
			};
		})
	);
	const standText = { ja: 'ja', nein: 'nein', offen: 'noch offen' } as const;

	let gewaehlt = $state<{ id: ErlaubnisId; stand: Stand }>();
	let offen = $state(false);
	const satz = $derived(
		gewaehlt ? erlaubnisSatz(gewaehlt.id, kind.vorname, gewaehlt.stand) : undefined
	);
</script>

<ul class="raster">
	{#each karten as k (k.id)}
		<li>
			<button
				type="button"
				aria-haspopup="dialog"
				class="karte {k.stand}"
				class:vorschlag={k.vorschlag}
				onclick={() => {
					gewaehlt = { id: k.id, stand: k.stand };
					offen = true;
				}}
			>
				<span class="punkt" aria-hidden="true"
					>{#if k.stand === 'ja'}<Icon
							name="check"
							groesse={12}
						/>{:else if k.stand === 'nein'}<Icon name="x" groesse={12} />{:else}?{/if}</span
				>
				<span class="symbol" aria-hidden="true"><Icon name={k.icon} groesse={24} /></span>
				<span class="name"
					>{k.kurz}<span class="unsichtbar"
						>: {standText[k.stand]}{k.vorschlag
							? `, Vorschlag von ${k.vorschlag.vonName}`
							: ''}</span
					></span
				>
			</button>
		</li>
	{/each}
</ul>
<Erklaerung bind:offen titel={satz?.titel ?? ''} text={satz?.text}>
	{#snippet ausloeser()}{/snippet}
</Erklaerung>
{#if karten.some((k) => k.vorschlag)}
	<p class="legende">
		<span class="muster" aria-hidden="true"></span> Gestrichelt: Vorschlag, gilt schon, wartet auf die
		Eltern.
	</p>
{/if}

<style>
	.raster {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--abstand-2);
	}
	@media (min-width: 640px) {
		.raster {
			grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
		}
	}
	.raster li {
		display: flex;
	}
	.karte {
		position: relative;
		width: 100%;
		font: inherit;
		color: inherit;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 84px;
		padding: var(--abstand-3) var(--abstand-1) var(--abstand-2);
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
		border: 1.5px solid transparent;
		text-align: center;
	}
	.karte:is(:hover, :active) {
		border-color: var(--akzent);
	}
	.symbol {
		display: grid;
		place-items: center;
		color: var(--akzent);
	}
	.name {
		font-size: var(--text-klein);
		font-weight: 700;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	.offen .name {
		color: var(--text-leise);
		font-weight: 400;
	}
	.punkt {
		position: absolute;
		top: 6px;
		right: 6px;
		width: 20px;
		height: 20px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		font-size: 11px;
		font-weight: 700;
		line-height: 1;
		color: #ffffff;
	}
	.ja .punkt {
		background: var(--erfolg);
	}
	.nein .punkt {
		background: var(--warnung);
	}
	.offen .punkt {
		background: transparent;
		color: var(--text-leise);
		border: 1.5px dashed var(--farbe-linie);
	}
	.karte.vorschlag {
		background: var(--vorschlag-flaeche);
		border: 1.5px dashed var(--vorschlag-rand);
	}
	.vorschlag .punkt {
		background: var(--hinweis);
		color: var(--text);
		border: none;
	}
	.legende {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: var(--abstand-2) 0 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.muster {
		width: 18px;
		height: 12px;
		flex-shrink: 0;
		border-radius: var(--radius-klein);
		background: var(--vorschlag-flaeche);
		border: 1.5px dashed var(--vorschlag-rand);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}
</style>
