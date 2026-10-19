<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { kindBearbeiten } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { ErlaubnisId, Erlaubnisse, Kind } from '#lib/verwaltung/modell.ts';
	import { erlaubnisKatalog } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Erlaubnisse der Eltern bearbeiten (Paket 4): je Erlaubnis Ja oder Nein.
	 * Fotos stehen nicht zur Wahl, sie folgen der Einwilligung unten (Spez.
	 * §4.5). Gespeichert wird der ganze Satz, Fotos unverändert.
	 */
	let { kind, stichtag }: { kind: Kind; stichtag: string } = $props();

	type Wahl = 'ja' | 'nein' | '';
	const bearbeitbar = erlaubnisKatalog.filter((e) => e.id !== 'fotos');

	let offen = $state(false);
	let entwurf = $state<Partial<Record<ErlaubnisId, Wahl>>>({});

	const alsWahl = (w: boolean | undefined): Wahl => (w === true ? 'ja' : w === false ? 'nein' : '');

	function oeffnen() {
		entwurf = Object.fromEntries(bearbeitbar.map((e) => [e.id, alsWahl(kind.erlaubnisse[e.id])]));
		offen = true;
	}

	function speichern() {
		const neu: Erlaubnisse = { ...$state.snapshot(kind.erlaubnisse) };
		for (const e of bearbeitbar) {
			const w = entwurf[e.id];
			if (w === 'ja') neu[e.id] = true;
			else if (w === 'nein') neu[e.id] = false;
		}
		melden(
			kindBearbeiten(kind.id, { erlaubnisse: neu }, stichtag)
				? 'Erlaubnisse gespeichert.'
				: 'Nichts geändert.'
		);
	}
</script>

<Knopf onclick={oeffnen} aria-label="Erlaubnisse bearbeiten">Bearbeiten</Knopf>

<Bestaetigung
	bind:offen
	titel="Erlaubnisse für {kind.vorname}"
	bestaetigenText="Speichern"
	onbestaetigen={speichern}
>
	<ul class="liste">
		{#each bearbeitbar as e (e.id)}
			<li>
				<span class="name"><span aria-hidden="true">{e.symbol}</span> {e.label}</span>
				<Umschalter
					bezeichnung={e.label}
					optionen={[
						{ id: 'ja', label: 'Ja' },
						{ id: 'nein', label: 'Nein' }
					]}
					bind:wert={() => entwurf[e.id] ?? '', (w: Wahl) => (entwurf[e.id] = w)}
				/>
			</li>
		{/each}
		<li class="fotos">
			<span class="name"><span aria-hidden="true">📷</span> Fotos in der Gruppe</span>
			<span class="verweis">Richtet sich nach der Einwilligung zu Fotos (unten).</span>
		</li>
	</ul>
</Bestaetigung>

<style>
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		color: var(--text);
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 6px 12px;
		padding: 8px 0;
		border-top: 1px solid var(--farbe-linie);
	}
	li:first-child {
		border-top: none;
		padding-top: 0;
	}
	.name {
		font-weight: 700;
		min-width: 0;
	}
	.verweis {
		font-size: 14px;
		color: var(--text-leise);
	}
</style>
