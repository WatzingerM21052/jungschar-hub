<script lang="ts">
	import AktionArchiv from '#lib/components/archiv/AktionArchiv.svelte';
	import { aktionVorbei } from '#lib/demo/archiv.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { resolve } from '$app/paths';
	import AktionsBild from '#lib/components/AktionsBild.svelte';
	import Fortschritt from '#lib/components/Fortschritt.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import StatusChip from '#lib/components/StatusChip.svelte';
	import { wortschatz } from '#lib/wortschatz.ts';
	import {
		aktionen,
		angemeldeteKinder,
		anmeldeStatus,
		type AktionDetail
	} from '#lib/demo/aktionen.ts';
	import { kinderDesKontos } from '#lib/demo/familie.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';

	const heute = demoStichtag(tagSchluessel(new Date()));

	// Design-Runde D1 (Spez. §2): Familie und Jugend sehen in der Fußzeile den
	// Stand der eigenen Kinder. Die Karte der Leitung bleibt, wie sie ist.
	const kinder = $derived(demo.rolle === 'leitung' ? [] : kinderDesKontos());
	function fusszeile(aktion: AktionDetail): { haken: boolean; text: string } {
		if (demo.rolle === 'leitung')
			return { haken: false, text: `Anmeldung bis ${aktion.anmeldeschlussText}` };
		const ids = angemeldeteKinder(
			aktion.id,
			kinder.map((k) => k.id),
			demo.termine
		);
		// Angemeldet steht mit Haken-Icon davor (Rework P1).
		if (ids.length) {
			if (demo.rolle === 'jugend') return { haken: true, text: 'Du bist angemeldet' };
			const namen = kinder.filter((k) => ids.includes(k.id)).map((k) => k.vorname);
			return { haken: true, text: `${namen.join(', ')} angemeldet` };
		}
		return {
			haken: false,
			text:
				anmeldeStatus(aktion, heute) === 'geschlossen'
					? 'Anmeldung beendet'
					: `Anmeldung bis ${aktion.anmeldeschlussText}`
		};
	}
</script>

<svelte:head><title>{wortschatz.aktionen.name} · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel={wortschatz.aktionen.name}
	untertitel="Ausflüge, Sternsingen und Lager. Alles, wofür man sich anmelden kann."
/>

<ul class="liste">
	<!-- Archiv (28.11.): Vorbei steht unten im Archiv, nicht mehr in der Liste. -->
	{#each aktionen.filter((a) => !aktionVorbei(a)) as aktion (aktion.id)}
		{@const fuss = fusszeile(aktion)}
		<li>
			<a class="karte" href={resolve('/aktionen/[id]', { id: aktion.id })}>
				<!-- Rework P10 (Brief §9.2): Titelbild oben bis an den Rand, darunter der Inhalt. -->
				<AktionsBild id={aktion.id} />
				<div class="inhalt">
					<div class="kopf">
						<StatusChip status={anmeldeStatus(aktion, heute)} />
						<span class="zeit">{aktion.zeitraum}</span>
					</div>
					<h2>{aktion.titel}</h2>
					<p>{aktion.kurz}</p>
					<Fortschritt angemeldet={aktion.angemeldet} plaetze={aktion.plaetze} />
					<span class="mehr"
						>{#if fuss.haken}<Icon name="check" groesse="1em" />
						{/if}{fuss.text} · Details
						<Icon name="chevron-right" groesse="1em" /></span
					>
				</div>
			</a>
		</li>
	{/each}
</ul>

<AktionArchiv />

<style>
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 760px) {
		.liste {
			grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
			gap: var(--abstand-4);
		}
	}
	.karte {
		height: 100%;
		display: flex;
		flex-direction: column;
		background: var(--flaeche);
		border-radius: var(--radius-blatt-b);
		color: var(--text);
		text-decoration: none;
		border: 1px solid transparent;
		transition: border-color 0.15s ease;
		overflow: hidden;
	}
	.inhalt {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
	}
	/* Karten ohne Schatten (Rework P1): Hover nur über die Randfarbe. */
	.karte:hover {
		border-color: var(--akzent);
	}
	.kopf {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--abstand-2);
		flex-wrap: wrap;
	}
	.zeit {
		font-size: var(--text-klein);
		color: var(--text-leise);
		font-weight: 500;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.1;
	}
	p {
		margin: 0;
		color: var(--text-leise);
	}
	.mehr {
		margin-top: auto;
		font-size: 14px;
		font-weight: 700;
		color: var(--akzent);
	}
</style>
