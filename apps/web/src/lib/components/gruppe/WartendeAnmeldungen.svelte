<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { wartendeAnmeldungen } from '#lib/demo/auswahl.svelte.ts';
	import { anmeldungAblehnen, anmeldungBestaetigen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Verwaltungsgruppe, WartendeAnmeldung } from '#lib/verwaltung/modell.ts';
	import { alterAm, datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Anmeldungen über den Gruppen-Code, die auf die GL warten (Spez. §4.1
	 * Weg 2). Ohne wartende Anmeldung zeigt die Komponente nichts.
	 */
	let { gruppe, stichtag }: { gruppe: Verwaltungsgruppe; stichtag: string } = $props();

	const uid = $props.id();
	const liste = $derived(wartendeAnmeldungen(gruppe.id));
	let abzulehnen = $state<WartendeAnmeldung>();
	let rueckfrage = $state(false);

	function bestaetigen(a: WartendeAnmeldung) {
		if (anmeldungBestaetigen(a.id)) melden(`${a.vorname} ist jetzt in der Gruppe.`);
	}

	function ablehnenFragen(a: WartendeAnmeldung) {
		abzulehnen = a;
		rueckfrage = true;
	}

	function ablehnen() {
		if (abzulehnen && anmeldungAblehnen(abzulehnen.id)) melden('Anmeldung abgelehnt.');
	}
</script>

{#if liste.length}
	<section aria-labelledby="wartend-{uid}">
		<h2 class="abschnitt" id="wartend-{uid}">Anmeldung wartet ({liste.length})</h2>
		<ul class="liste">
			{#each liste as a (a.id)}
				<li class="eintrag">
					<div class="text">
						<strong class="name"
							>{a.vorname}
							{a.nachname}{#if a.geburtsdatum}<span class="alter"
									>, {alterAm(a.geburtsdatum, stichtag)} Jahre</span
								>{/if}</strong
						>
						<span class="meta">angemeldet von {a.elternName} am {datumText(a.datum)}</span>
					</div>
					<div class="knoepfe">
						<Knopf variante="haupt" onclick={() => bestaetigen(a)}>Bestätigen</Knopf>
						<Knopf onclick={() => ablehnenFragen(a)}>Ablehnen</Knopf>
					</div>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<Bestaetigung
	bind:offen={rueckfrage}
	titel="Anmeldung von {abzulehnen?.vorname ?? ''} ablehnen?"
	bestaetigenText="Ablehnen"
	gefaehrlich
	onbestaetigen={ablehnen}
>
	Die Anmeldung verschwindet, {abzulehnen?.vorname ?? 'das Kind'} kommt nicht in die Gruppe. Die Eltern
	können ihr Kind später wieder anmelden.
</Bestaetigung>

<style>
	.abschnitt {
		margin: 0 0 12px;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.eintrag {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px 16px;
		padding: 14px 16px;
		background: var(--flaeche);
		border-radius: 18px;
		box-shadow: inset 4px 0 0 var(--akzent);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.alter {
		font-weight: 400;
		color: var(--text-leise);
	}
	.meta {
		font-size: 13px;
		color: var(--text-leise);
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
</style>
