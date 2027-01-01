<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import { wechselLaden } from '#lib/echt/wechsel.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { absageText } from '#lib/testraum/kinder.ts';
	import { amServerWechsel, type ServerWechsel } from '#lib/testraum/wechsel.ts';

	/* Kinder, die aus einer anderen Gruppe kommen sollen (Entscheidung 0039). */
	let {
		liste,
		gruppenname,
		gesperrt,
		onfertig
	}: {
		liste: readonly ServerWechsel[];
		gruppenname: (id: string) => string;
		gesperrt: boolean;
		/** Ein Kind ist jetzt in der Gruppe. */
		onfertig: () => unknown;
	} = $props();

	const HOECHSTENS = 20;
	let mehr = $state(HOECHSTENS);
	let laeuft = $state('');
	let ablehnen = $state<ServerWechsel>();
	let offen = $state(false);

	async function antworten(was: 'annehmen' | 'ablehnen', w: ServerWechsel) {
		const e = await amServerWechsel(was, w.id);
		// Inzwischen zurückgezogen: Die Liste zeigt gleich den neuen Stand.
		if (e.art !== 'ok') await wechselLaden();
		return absageText(e);
	}
</script>

<section class="karte" aria-labelledby="kommen-titel">
	<h2 id="kommen-titel" tabindex="-1">Kommen zu euch</h2>
	<ul>
		{#each liste.slice(0, mehr) as w (w.id)}
			{@const name = `${w.vorname} ${w.nachname}`}
			<li>
				<span class="symbol" aria-hidden="true"><Icon name="arrow-left-right" groesse={22} /></span>
				<div class="text">
					<strong>{name}</strong>
					<span class="leise"
						>{[
							w.alter === null ? 'Alter offen' : `${w.alter} Jahre`,
							`aus ${gruppenname(w.von)}`,
							w.vonName && `von ${w.vonName}`
						]
							.filter(Boolean)
							.join(' · ')}</span
					>
				</div>
				{#if !gesperrt}
					<div class="knoepfe">
						<Knopf
							aria-label="Ablehnen: {name}"
							aria-disabled={laeuft === w.id || undefined}
							onclick={() => {
								if (laeuft === w.id) return;
								ablehnen = w;
								offen = true;
							}}>Ablehnen</Knopf
						>
						<ErfolgKnopf
							variante="haupt"
							art="aufnehmen"
							ansage="Angenommen"
							aria-label="Annehmen: {name}"
							onlaeuft={(ja) => (laeuft = ja ? w.id : '')}
							absenden={() => antworten('annehmen', w)}
							onaktion={() => {
								melden(`${w.vorname} ist jetzt in eurer Gruppe.`);
								onfertig();
							}}>Annehmen</ErfolgKnopf
						>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
	{#if liste.length > mehr}<Knopf onclick={() => (mehr += HOECHSTENS)}>Mehr anzeigen</Knopf>{/if}
	{#if gesperrt}<NichtFreigeschaltet />{/if}
</section>

<Bestaetigung
	bind:offen
	rueckmeldung="ablehnen"
	titel="Wechsel von {ablehnen?.vorname ?? ''} ablehnen?"
	bestaetigenText="Ablehnen"
	gefaehrlich
	absenden={async () => (ablehnen ? antworten('ablehnen', ablehnen) : undefined)}
	onbestaetigen={() => {
		melden('Wechsel abgelehnt.');
		void wechselLaden();
	}}
>
	{ablehnen?.vorname} bleibt in der bisherigen Gruppe.
</Bestaetigung>

<style>
	.karte {
		display: grid;
		gap: var(--abstand-4);
		margin-bottom: var(--abstand-5);
		padding: var(--abstand-5);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h3);
	}
	ul {
		display: grid;
		gap: var(--abstand-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-3);
	}
	li + li {
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	.symbol {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: var(--flaeche-zart);
		color: var(--akzent);
	}
	.text {
		display: grid;
		flex: 1 1 160px;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.knoepfe {
		display: flex;
		gap: var(--abstand-2);
		margin-left: auto;
	}
</style>
