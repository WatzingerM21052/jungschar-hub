<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import FamilienStammblatt from '#lib/components/meinkind/FamilienStammblatt.svelte';
	import { eigeneKinder, familie, meineKinder, meineRechteFuer } from '#lib/demo/familie.svelte.ts';
	import { gruppenName } from '#lib/demo/gruppenNamen.svelte.ts';
	import { meineInfoKinder } from '#lib/demo/infoElternAktionen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { tagPlus } from '#lib/leitung.ts';
	import {
		datenAktuellFaellig,
		gesundheitGueltig,
		sichtbareVorschlaege,
		widerrufLaeuftBis
	} from '#lib/verwaltung/einwilligung.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';
	import { alterAm, datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * „Meine Kinder“ (Paket 4): je Kind eine Karte mit dem, was gerade zu tun
	 * ist. Jugendliche und Mitglieder ab 18 („Meine Daten“) haben nur sich
	 * selbst und sehen ihr Stammblatt direkt.
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const kinder = $derived(meineKinder());
	const farben = $derived(new Map(eigeneKinder().map((k) => [k.id, k.farbe])));
	const istEltern = $derived(demo.rolle === 'eltern');
	// Paket 5d: Volljährige Mitglieder, die dieses Konto freiwillig informiert
	// halten. Nur ansehen, darum ohne Marken und ohne Eltern-Rechte.
	const infoKinder = $derived(istEltern ? meineInfoKinder(heute) : []);

	type Marke = { text: string; ton?: 'warnung' | 'vorschlag' | 'zweit' };
	function marken(kind: Kind): Marke[] {
		const rechte = meineRechteFuer(kind, heute);
		// Volljähriges Mitglied mit eigenem Konto entscheidet allein: die Eltern
		// dürfen hier gar nichts mehr (Spez. §4.3, Follow-up G, Task 3 Review).
		if (!rechte.daten && !rechte.erlaubnisse && !rechte.einwilligungen)
			return [{ text: 'Entscheidet selbst' }];
		const m: Marke[] = [];
		if (!kind.einwilligung.datenschutz && rechte.einwilligungen)
			m.push({ text: 'Datenschutzinfo bestätigen', ton: 'zweit' });
		if (rechte.daten && !gesundheitGueltig(kind.einwilligung, heute))
			m.push({ text: 'Notfallkarte nicht ausgefüllt', ton: 'warnung' });
		const n = sichtbareVorschlaege(kind, rechte, heute).length;
		if (n)
			m.push({
				text: `${n} ${n === 1 ? 'Vorschlag' : 'Vorschläge'} zu bestätigen`,
				ton: 'vorschlag'
			});
		const bis = widerrufLaeuftBis(kind.einwilligung, heute);
		if (bis) m.push({ text: `Widerruf läuft bis ${datumText(tagPlus(bis, -1))}` });
		if (rechte.daten && datenAktuellFaellig(kind, heute))
			m.push({ text: 'Daten bestätigen', ton: 'zweit' });
		return m;
	}

	const zusatz = (kind: Kind) =>
		[
			kind.geburtsdatum ? `${alterAm(kind.geburtsdatum, heute)} Jahre` : null,
			kind.gruppen.map((g) => gruppenName(g)).join(' + ') || null
		]
			.filter(Boolean)
			.join(' · ');
</script>

<svelte:head>
	<title>{istEltern ? 'Meine Kinder' : 'Meine Daten'} · Jungschar-Hub</title>
</svelte:head>

{#if !istEltern && kinder.length}
	{#key kinder[0].id}
		<FamilienStammblatt kind={kinder[0]} stichtag={heute} titel="Meine Daten" />
	{/key}
{:else if istEltern}
	<SeitenKopf
		titel="Meine Kinder"
		untertitel="{familie.name} · Stammblatt, Notfallkarte und Einwilligungen"
	>
		{#snippet aktionen()}
			<Knopf variante="haupt" onclick={() => goto(resolve('/mehr/kinder/anmelden'))}
				>{wortschatz.kindHinzufuegen.name}</Knopf
			>
		{/snippet}
	</SeitenKopf>
	{#if kinder.length}
		<ul class="karten">
			{#each kinder as kind (kind.id)}
				{@const liste = marken(kind)}
				<li>
					<a class="karte" href={resolve('/mehr/kinder/[kind]', { kind: kind.id })}>
						<span class="initiale" style:background={farben.get(kind.id)} aria-hidden="true"
							>{kind.vorname.charAt(0)}</span
						>
						<span class="text">
							<strong class="name">{kind.vorname} {kind.nachname}</strong>
							<span class="zusatz">{zusatz(kind)}</span>
							{#if liste.length}
								<span class="marken">
									{#each liste as m (m.text)}
										<span class="marke {m.ton ?? ''}">{m.text}</span>
									{/each}
								</span>
							{:else}
								<span class="marken"
									><span class="marke gut"><Icon name="check" groesse="1em" /> Alles aktuell</span
									></span
								>
							{/if}
						</span>
						<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse="1em" /></span
						>
					</a>
				</li>
			{/each}
		</ul>
	{:else}
		<Leer
			titel="Noch kein Kind verbunden."
			text="Mit dem Einladungs-Link der Gruppenleitung erscheint euer Kind hier."
		/>
	{/if}

	{#if infoKinder.length}
		<section class="informiert" aria-labelledby="informiert-titel">
			<h2 id="informiert-titel">Ihr werdet informiert</h2>
			<ul class="karten">
				{#each infoKinder as { kind } (kind.id)}
					<li>
						<a class="karte" href={resolve('/mehr/kinder/info/[kind]', { kind: kind.id })}>
							<span class="initiale info" aria-hidden="true">{kind.vorname.charAt(0)}</span>
							<span class="text">
								<strong class="name">{kind.vorname} {kind.nachname}</strong>
								<span class="zusatz">Hält euch freiwillig informiert · nur ansehen</span>
							</span>
							<span class="pfeil" aria-hidden="true"
								><Icon name="chevron-right" groesse="1em" /></span
							>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
{:else}
	<SeitenKopf titel="Meine Daten" />
	<Leer
		titel="Hier gibt es nichts zu sehen."
		text="Das Stammblatt der Kinder findest du als Leitung im Leitungsraum."
	/>
{/if}

<style>
	.karten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 380px), 1fr));
	}
	.karte {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-3);
		min-height: 88px;
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		color: var(--text);
		text-decoration: none;
	}
	.karte:hover {
		box-shadow: inset 0 0 0 2px var(--akzent-hell);
	}
	.karte:hover .pfeil {
		color: var(--akzent);
	}
	.initiale {
		width: 52px;
		height: 52px;
		flex-shrink: 0;
		display: grid;
		place-items: center;
		border-radius: 50%;
		color: #ffffff;
		font-family: var(--schrift-anzeige);
		font-size: 22px; /* Initiale im Kreis */
		line-height: 1;
	}
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.name {
		font-size: 18px;
		overflow-wrap: anywhere;
	}
	.zusatz {
		font-size: 14px;
		color: var(--text-leise);
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
		margin-top: var(--abstand-2);
	}
	.marke {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		padding: var(--abstand-1) 11px;
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--farbe-petrol-900);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.marke.warnung {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.marke.vorschlag {
		background: var(--vorschlag-flaeche);
		color: var(--vorschlag-text);
		border: 1.5px dashed var(--vorschlag-rand);
		padding: 2.5px 9.5px; /* 1,5-px-Strichelrand ausgeglichen, gleich groß wie die anderen Marken */
	}
	.marke.zweit {
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	.marke.gut {
		background: transparent;
		color: var(--erfolg);
		padding-left: 0;
	}
	.informiert {
		display: grid;
		gap: var(--abstand-3);
		margin-top: var(--abstand-6);
	}
	.informiert h2 {
		margin: 0;
		font-size: var(--text-h3);
	}
	.initiale.info {
		background: var(--farbe-petrol-500);
	}
	.pfeil {
		align-self: center;
		font-size: 28px;
		line-height: 1;
		color: var(--text-leise);
	}
</style>
