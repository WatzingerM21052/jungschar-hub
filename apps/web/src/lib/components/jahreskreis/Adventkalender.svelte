<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import type { Tuer } from '#lib/advent.ts';
	import { adventTag, echtHeute } from '#lib/festtage.ts';
	import { offeneTueren, tuerOeffnen } from '#lib/jahreskreis.svelte.ts';

	/* Adventkalender (0053): im Dezember eine Zeile auf der Startseite, die Türchen im Dialog. */
	const heute = echtHeute();
	const tag = adventTag(heute);
	const jahr = heute.slice(0, 4);
	const offen = $derived(offeneTueren(jahr));

	let zeigen = $state(false);
	let gewaehlt = $state<number | null>(null);
	let loesung = $state(false);
	let tueren = $state.raw<Tuer[]>([]);
	const tuer = $derived(tueren.find((t) => t.tag === gewaehlt));

	// Der Vorrat kommt erst beim Öffnen, sonst lädt ihn jedes Gerät das ganze Jahr mit.
	async function auf() {
		tueren = (await import('#lib/advent.ts')).adventkalender(Number(jahr));
		gewaehlt = null;
		zeigen = true;
	}
	function oeffnen(t: number) {
		if (!tag || t > tag) return;
		tuerOeffnen(jahr, t);
		loesung = false;
		gewaehlt = t;
	}
</script>

{#if tag}
	<button type="button" class="advent theme-karte" aria-haspopup="dialog" onclick={auf}>
		<span class="zahl" aria-hidden="true">{tag}</span>
		<span class="worte"
			><strong>Adventkalender</strong><span
				>{offen.includes(tag) ? 'Heute schon geöffnet' : `Türchen ${tag} wartet`}</span
			></span
		>
		<Icon name="chevron-right" groesse={20} />
	</button>

	<Bestaetigung
		bind:offen={zeigen}
		titel="Adventkalender"
		icon="star"
		groesse="mittel"
		abbrechen={false}
		bestaetigenText="Schließen"
	>
		<div class="inhalt" aria-live="polite">
			{#if tuer}
				<span class="art"><Icon name={tuer.icon} groesse={18} />{tuer.tag} · {tuer.art}</span>
				<p>{tuer.text}</p>
				{#if tuer.loesung}
					{#if loesung}<p class="loesung">{tuer.loesung}</p>
					{:else}<button type="button" class="knopf" onclick={() => (loesung = true)}
							>Lösung zeigen</button
						>{/if}
				{/if}
			{:else}
				<p class="leise">Tippe auf ein Türchen.</p>
			{/if}
		</div>
		<ol>
			{#each tueren as t (t.tag)}
				<li>
					<button
						type="button"
						class="tuer"
						class:offen={offen.includes(t.tag)}
						class:heute={t.tag === tag}
						aria-pressed={t.tag === gewaehlt}
						aria-label="Türchen {t.tag}{offen.includes(t.tag) ? ', offen' : ''}"
						disabled={t.tag > tag}
						onclick={() => oeffnen(t.tag)}
						>{#if offen.includes(t.tag)}<Icon
								name={t.icon}
								groesse={20}
							/>{:else}{t.tag}{/if}</button
					>
				</li>
			{/each}
		</ol>
	</Bestaetigung>
{/if}

<style>
	.advent {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		width: 100%;
		min-height: 72px;
		padding: var(--abstand-3) var(--abstand-4);
		border: 0;
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.zahl {
		display: grid;
		flex: none;
		place-items: center;
		width: 48px;
		height: 48px;
		border-radius: 12px;
		background: #7b2335;
		color: #fff6e3;
		font-family: var(--schrift-anzeige);
		font-size: 1.6rem;
	}
	.worte {
		display: grid;
		flex: 1;
		min-width: 0;
	}
	.worte span,
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.inhalt {
		display: grid;
		align-content: center;
		justify-items: center;
		gap: var(--abstand-2);
		box-sizing: border-box;
		min-height: 168px;
		margin-bottom: var(--abstand-4);
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--akzent-hell);
		color: var(--text);
		text-align: center;
	}
	.inhalt p {
		margin: 0;
		max-width: 38ch;
		font-size: 1.15rem;
		text-wrap: balance;
	}
	.inhalt .loesung {
		font-weight: 700;
	}
	.art {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.knopf {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid currentColor;
		border-radius: var(--radius-pille);
		background: none;
		color: inherit;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	ol {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.tuer {
		display: grid;
		place-items: center;
		width: 100%;
		min-height: 48px;
		border: 0;
		border-radius: 10px;
		background: #7b2335;
		color: #fff6e3;
		font-family: var(--schrift-anzeige);
		font-size: 1.25rem;
		cursor: pointer;
	}
	/* Abwechselnd Rot und Tannengrün, wie ein gedruckter Kalender. */
	li:nth-child(3n + 2) .tuer {
		background: #1f4d3a;
	}
	li .tuer.offen {
		border: 1.5px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--akzent);
	}
	.tuer.heute:not(.offen) {
		box-shadow: 0 0 0 3px #e0b04a;
	}
	.tuer[aria-pressed='true'] {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	.tuer:disabled {
		opacity: 0.45;
		cursor: default;
	}
	button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
</style>
