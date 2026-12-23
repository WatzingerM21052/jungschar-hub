<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import FamilienStammblatt from '#lib/components/meinkind/FamilienStammblatt.svelte';
	import KindAusweis from '#lib/components/meinkind/KindAusweis.svelte';
	import KinderMappe, { type KindBlatt } from '#lib/components/meinkind/KinderMappe.svelte';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import {
		eigeneKinder,
		familie,
		kinderFuerAnzeige,
		meineKinder,
		meineRechteFuer,
		seitFuer,
		termineFuer
	} from '#lib/demo/familie.svelte.ts';
	import { gruppenName } from '#lib/demo/gruppenNamen.svelte.ts';
	import { meineInfoKinder } from '#lib/demo/infoElternAktionen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { tagPlus } from '#lib/leitung.ts';
	import { naechsteTermine, stempelFuer } from '#lib/meinkind/ausweis.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';
	import { alterAm, datumText } from '#lib/verwaltung/stammblatt.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * „Meine Kinder“ (Paket 4): je Kind ein Jungschar-Ausweis (Entwurf 6.12.,
	 * „Kombi C4 + C5“, Komponente `KindAusweis`) mit Gruppenszene, Pass-Reihe,
	 * den nächsten Terminen und den drei Stempeln Stammblatt, Notfallkarte und
	 * Einwilligungen. Seit 6.12. unter Einstellungen → Designs wählbar: A
	 * „Familienmappe“, B „Erst das Wichtige“ (`KinderMappe`) und C1 „Ausweis
	 * klassisch“ (`KindAusweis` mit `form="original"`). Jugendliche und Mitglieder ab 18
	 * („Meine Daten“) haben nur sich selbst und sehen ihr Stammblatt direkt.
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const kinder = $derived(meineKinder());
	const famKinder = $derived(new Map(eigeneKinder().map((k) => [k.id, k])));
	const istEltern = $derived(demo.rolle === 'eltern');
	// Paket 5d: Volljährige Mitglieder, die dieses Konto freiwillig informiert
	// halten. Nur ansehen, darum ohne Stempel und ohne Eltern-Rechte.
	const infoKinder = $derived(istEltern ? meineInfoKinder(heute) : []);

	/** Abzeichen im Pass, auch aus dem Katalog gelöschte bleiben (wie im Abenteuer-Pass). */
	function passVon(kindId: string) {
		return (demo.abzeichen[kindId] ?? []).flatMap((vergeben) => {
			const art = demo.abzeichenKatalog.find((a) => a.id === vergeben.id);
			return art ? [{ id: art.id, titel: art.titel, motiv: art.motiv, datum: vergeben.datum }] : [];
		});
	}

	/** Die nächsten zwei Termine des Kindes; Gottesdienste nur, wenn es in der Woche dient. */
	function termineVon(kind: Kind) {
		const fam = famKinder.get(kind.id);
		const eigene = termineFuer(demo.termine, 'eltern', kind.id).filter(
			(t) => !t.gottesdienst || (fam ? kinderFuerAnzeige(t, [fam]).length > 0 : false)
		);
		return naechsteTermine(eigene, heute);
	}

	const form = $derived(design('kinder'));
	const blaetter = $derived<KindBlatt[]>(
		kinder.map((kind) => {
			const a = ausweis(kind);
			return {
				id: kind.id,
				vorname: kind.vorname,
				name: `${kind.vorname} ${kind.nachname}`,
				initiale: kind.vorname.charAt(0),
				farbe: famKinder.get(kind.id)?.farbe ?? 'var(--farbe-petrol-500)',
				gruppe: kind.gruppen.map((g) => gruppenName(g)).join(' · ') || 'Jungschar',
				alter: kind.geburtsdatum ? alterAm(kind.geburtsdatum, heute) : undefined,
				abzeichen: a.pass.length,
				termine: a.termine,
				stempel: a.stempel
			};
		})
	);

	function ausweis(kind: Kind) {
		const pass = passVon(kind.id);
		return {
			pass,
			seit: seitFuer(
				kind.id,
				pass.map((a) => a.datum),
				heute
			),
			termine: termineVon(kind),
			stempel: stempelFuer(kind, meineRechteFuer(kind, heute), heute, (bis) =>
				datumText(tagPlus(bis, -1))
			)
		};
	}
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
				><Icon name="plus" groesse={18} /> {wortschatz.kindHinzufuegen.name}</Knopf
			>
		{/snippet}
	</SeitenKopf>
	{#if kinder.length && (form === 'mappe' || form === 'wichtig')}
		<KinderMappe kinder={blaetter} {form} />
	{:else if kinder.length}
		<ul class="ausweise">
			{#each kinder as kind (kind.id)}
				{@const a = ausweis(kind)}
				<li>
					<KindAusweis
						id={kind.id}
						name="{kind.vorname} {kind.nachname}"
						initiale={kind.vorname.charAt(0)}
						farbe={famKinder.get(kind.id)?.farbe ?? 'var(--farbe-petrol-500)'}
						gruppe={kind.gruppen.map((g) => gruppenName(g)).join(' · ') || 'Jungschar'}
						gruppen={kind.gruppen}
						alter={kind.geburtsdatum ? alterAm(kind.geburtsdatum, heute) : undefined}
						seit={a.seit}
						abzeichen={a.pass}
						termine={a.termine}
						stempel={a.stempel}
						form={form === 'original' ? 'original' : 'kombi'}
					/>
				</li>
			{/each}
		</ul>
	{:else}
		<Leer
			titel="Noch kein Kind verbunden."
			text="Mit dem Einladungs-Link der Gruppenleitung erscheint dein Kind hier."
		/>
	{/if}

	{#if infoKinder.length}
		<section class="informiert" aria-labelledby="informiert-titel">
			<h2 id="informiert-titel">Du wirst informiert</h2>
			<ul class="karten">
				{#each infoKinder as { kind } (kind.id)}
					<li>
						<a class="karte" href={resolve('/mehr/kinder/info/[kind]', { kind: kind.id })}>
							<span class="initiale" aria-hidden="true">{kind.vorname.charAt(0)}</span>
							<span class="text">
								<strong class="name">{kind.vorname} {kind.nachname}</strong>
								<span class="zusatz">Hält dich freiwillig informiert · nur ansehen</span>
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
	.ausweise {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-5);
	}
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
		background: var(--farbe-petrol-500);
		color: var(--akzent-text);
		font-family: var(--schrift-anzeige);
		font-size: var(--text-h2); /* Initiale im Kreis */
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
		font-size: var(--text-mittel);
		color: var(--text-leise);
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
	.pfeil {
		align-self: center;
		font-size: 28px;
		line-height: 1;
		color: var(--text-leise);
	}
</style>
