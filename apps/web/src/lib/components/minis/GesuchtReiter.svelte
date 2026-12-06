<script lang="ts">
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MinisStatus from '#lib/components/minis/MinisStatus.svelte';
	import { asset } from '$app/paths';
	import { vignetteBild } from '#lib/bilder.ts';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import Zeile from '#lib/components/Zeile.svelte';
	import ExtraKarte from '#lib/components/minis/extras/ExtraKarte.svelte';
	import VertretungStatus from '#lib/components/minis/VertretungStatus.svelte';
	import { gottesdienstKommend, type PlanGottesdienst } from '#lib/demo/minis.ts';
	import { planZeitraeume, uebernahmeZurueckziehen } from '#lib/demo/minisAktionen.svelte.ts';
	import {
		darfIchMelden,
		extraMelden,
		extraZurueckziehen,
		type ExtraSicht
	} from '#lib/demo/minisExtras.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { darfUebernehmen, verhindertAm, type Vertretung } from '#lib/minis/dienstwochen.ts';
	import { uhrzeit } from '#lib/minis/dran.ts';
	import { zeitAm, zeitFarbe } from '#lib/minis/kirchenjahr.ts';

	/*
	 * Reiter „Gesucht“ auf /minis (D3, Spez. §4; P9f2a §2.1): eine Liste nach
	 * Beginn, je Gottesdienst eine Karte mit Datumsmarke, darin je Abmeldung
	 * eine Zeile, dazwischen die Karten der Extra-Dienste. „… übernimmt“ als
	 * Umriss: Mehrere gefüllte Knöpfe untereinander wären laut (Designbild „Ein
	 * gefüllter Knopf je Ansicht“). Darunter die eigenen Übernahmen.
	 * Rückfragen stellt die Seite (`onuebernehmen`, `ongehtnicht`).
	 *
	 * Redesign 6.12. (User: „Karten nicht so unterschiedlich groß“): Vertretungs-
	 * und Extra-Karten haben denselben Aufbau – Kopf mit Datumsmarke, Titel und
	 * Altarglocke, eine Status-Marke, der Inhalt, unten hinter einer Linie die
	 * Knöpfe. Karten einer Reihe sind gleich hoch, die Knöpfe sitzen auf einer Linie.
	 */
	let {
		offene,
		extrasGesucht,
		minis,
		gottesdienste,
		jetzt,
		fuerKind,
		name,
		onuebernehmen,
		onpasst,
		ongehtnicht,
		uebernehmerWahl = $bindable('')
	}: {
		/** Offene Abmeldungen fremder Minis zu kommenden Gottesdiensten, nach Beginn. */
		offene: Vertretung[];
		extrasGesucht: ExtraSicht[];
		/** Die eigenen aktiven Minis. */
		minis: string[];
		gottesdienste: PlanGottesdienst[];
		jetzt: string;
		fuerKind: boolean;
		name: (id: string | undefined) => string;
		onuebernehmen: (v: Vertretung, g: PlanGottesdienst, wer: string) => void;
		onpasst: (terminId: string, mini: string) => void;
		ongehtnicht: (terminId: string, mini: string) => void;
		/** Auswahl „Wer übernimmt?“; liegt in der Seite, damit sie den Reiterwechsel übersteht. */
		uebernehmerWahl?: string;
	} = $props();

	const uid = $props.id();
	const mehrereMinis = $derived(minis.length > 1);
	const gd = (id: string) => gottesdienste.find((g) => g.id === id);
	const kommend = (g: PlanGottesdienst) => gottesdienstKommend(g, jetzt);

	const offenNachGottesdienst = $derived(
		offene.reduce<{ g: PlanGottesdienst; liste: Vertretung[] }[]>((gruppen, v) => {
			const letzte = gruppen.at(-1);
			if (letzte?.g.id === v.gottesdienstId) letzte.liste.push(v);
			else gruppen.push({ g: gd(v.gottesdienstId)!, liste: [v] });
			return gruppen;
		}, [])
	);
	const eigeneUebernahmen = $derived(
		demo.vertretungen.filter((v) => {
			const g = gd(v.gottesdienstId);
			return !!v.uebernimmt && minis.includes(v.uebernimmt) && !!g && kommend(g);
		})
	);
	const uebernahmenTitel = $derived(
		!fuerKind
			? 'Meine Übernahmen'
			: mehrereMinis
				? 'Übernahmen unserer Kinder'
				: `Übernahmen von ${name(minis[0])}`
	);

	// Wer übernimmt: bei einem Mini dieser, bei mehreren die Auswahl oben.
	const uebernehmer = $derived(
		minis.includes(uebernehmerWahl) ? uebernehmerWahl : (minis[0] ?? '')
	);
	function darfIch(v: Vertretung): boolean {
		const woche = demo.dienstwochen.find((w) => w.id === v.dienstwocheId);
		const g = gd(v.gottesdienstId);
		if (!uebernehmer || !woche || !g) return false;
		return darfUebernehmen({
			vertretung: v,
			miniId: uebernehmer,
			woche,
			gottesdienst: g,
			vertretungen: demo.vertretungen,
			zeitraeume: planZeitraeume()
		});
	}
	const uebernehmenText = $derived(
		fuerKind ? `${name(uebernehmer)} übernimmt` : 'Ich kann übernehmen'
	);

	// Eine Liste nach Beginn: Vertretungen je Gottesdienst und Extra-Dienste.
	type GesuchtEintrag =
		| { art: 'vertretung'; start: string; gruppe: { g: PlanGottesdienst; liste: Vertretung[] } }
		| { art: 'extra'; start: string; s: ExtraSicht };
	const gesuchtListe = $derived(
		[
			...offenNachGottesdienst.map((gruppe): GesuchtEintrag => ({
				art: 'vertretung',
				start: gruppe.g.start,
				gruppe
			})),
			...extrasGesucht.map((s): GesuchtEintrag => ({ art: 'extra', start: s.termin.start, s }))
		].sort((a, b) => a.start.localeCompare(b.start))
	);
	function extraMeldenFuer(terminId: string, mini: string) {
		const umkehr = extraMelden(terminId, mini);
		if (umkehr)
			melden('Gemeldet. Die Minis-Verantwortlichen bestätigen.', { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}
	function extraZurueck(terminId: string, mini: string) {
		const umkehr = extraZurueckziehen(terminId, mini);
		if (umkehr) melden('Zurückgezogen.', { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}
	function uebernahmeZurueck(v: Vertretung) {
		const umkehr = uebernahmeZurueckziehen(v.id);
		if (umkehr) melden('Übernahme zurückgezogen.', { rueckgaengig: umkehr });
	}
</script>

<div class="vertretung stapel-abschnitte">
	<div class="stapel-karte">
		<InfoBox
			>Hier steht, wo Minis gebraucht werden: Abmeldungen und Extra-Dienste wie Hochzeiten oder
			Begräbnisse. Die Minis-Verantwortlichen bestätigen jede Meldung.</InfoBox
		>
		{#if mehrereMinis && offene.length}
			<div class="wer-wahl">
				<label for="wer-{uid}">Wer übernimmt?</label>
				<select id="wer-{uid}" bind:value={uebernehmerWahl}>
					{#each minis as mini (mini)}
						<option value={mini}>{name(mini)}</option>
					{/each}
				</select>
			</div>
		{/if}
	</div>

	{#if gesuchtListe.length === 0}
		<Leer
			bild="kalender-erledigt"
			titel="Gerade wird niemand gesucht"
			text="Sobald jemand gebraucht wird, steht es hier."
		/>
	{:else}
		<ul class="liste">
			{#each gesuchtListe as e (e.art === 'extra' ? e.s.termin.id : e.gruppe.g.id)}
				{#if e.art === 'extra'}
					{@const s = e.s}
					{@const tag = s.termin.start.slice(0, 10)}
					<li id="extra-{s.termin.id}" tabindex="-1">
						<ExtraKarte
							sicht={s}
							{minis}
							{name}
							{fuerKind}
							darf={(mini) => darfIchMelden(s.termin.id, mini)}
							verhindert={(mini) => verhindertAm(planZeitraeume(), mini, tag)}
							onmelden={(mini) => extraMeldenFuer(s.termin.id, mini)}
							onzurueckziehen={(mini) => extraZurueck(s.termin.id, mini)}
							onpasst={(mini) => onpasst(s.termin.id, mini)}
							ongehtnicht={(mini) => ongehtnicht(s.termin.id, mini)}
						/>
					</li>
				{:else}
					{@const gruppe = e.gruppe}
					{@const tag = gruppe.g.start.slice(0, 10)}
					{@const kannIrgendwer = minis.length > 0 && gruppe.liste.some((v) => darfIch(v))}
					<li
						class="karte vertretung-karte"
						class:feiertag-karte={gruppe.g.feiertag}
						role="group"
						aria-labelledby="vk-{gruppe.g.id}"
					>
						<div class="vk-kopf">
							<Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} />
							<div class="vk-worte">
								<h2 id="vk-{gruppe.g.id}">{gruppe.g.titel}</h2>
								<span class="leise">{uhrzeit(gruppe.g.start)} · {gruppe.g.ort}</span>
							</div>
							<img
								class="glocke"
								src={asset(vignetteBild('altarglocke'))}
								alt=""
								width="64"
								height="64"
							/>
						</div>
						<div class="stand">
							<MinisStatus
								ton="gesucht"
								text={gruppe.liste.length === 1
									? 'Vertretung gesucht'
									: `${gruppe.liste.length} Vertretungen gesucht`}
							/>
						</div>
						<ul class="wer">
							{#each gruppe.liste as v (v.id)}
								<li>
									<Namensmarke vorname={name(v.von)} mitName={false} groesse={24} />
									<span>{name(v.von)} kann nicht</span>
								</li>
							{/each}
						</ul>
						{#if minis.length}
							<ul class="fuss">
								{#if kannIrgendwer}
									{#each gruppe.liste.filter((v) => darfIch(v)) as v (v.id)}
										<li>
											<Knopf
												variante="haupt"
												aria-label="{uebernehmenText}: {formatTag(gruppe.g.start)} für {name(
													v.von
												)}"
												onclick={() => onuebernehmen(v, gruppe.g, uebernehmer)}
												>{uebernehmenText}{gruppe.liste.length > 1
													? ` für ${name(v.von)}`
													: ''}</Knopf
											>
										</li>
									{/each}
								{:else}
									<li><span class="leise">Schon eingeteilt oder verhindert</span></li>
								{/if}
							</ul>
						{/if}
					</li>
				{/if}
			{/each}
		</ul>
	{/if}

	{#if eigeneUebernahmen.length}
		<section class="teil" aria-labelledby="uebernahmen-titel">
			<h2 class="ueberzeile" id="uebernahmen-titel">{uebernahmenTitel}</h2>
			<ul class="karte zeilen">
				{#each eigeneUebernahmen as v (v.id)}
					{@const g = gd(v.gottesdienstId)!}
					{@const tag = g.start.slice(0, 10)}
					<li class="gd">
						<div class="gd-zeile">
							<Zeile titel={g.titel} text="{uhrzeit(g.start)} · für {name(v.von)}">
								{#snippet vorne()}<Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} />{/snippet}
							</Zeile>
						</div>
						<div class="gd-aktionen">
							<div class="gd-mini">
								<VertretungStatus {v} {name} />
								{#if !v.bestaetigt && kommend(g)}
									<ErfolgKnopf
										art="zurueckziehen"
										ansage="Zurückgezogen"
										variante="leise"
										aria-label="Übernahme am {formatTag(g.start)} für {name(v.von)} zurückziehen"
										onaktion={() => uebernahmeZurueck(v)}>Zurückziehen</ErfolgKnopf
									>
								{/if}
							</div>
						</div>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>

<style>
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
		/* Karten einer Reihe gleich hoch; die Knöpfe sitzen unten auf einer Linie. */
		align-items: stretch;
	}
	.liste > li {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.liste > li > :global(.karte) {
		flex: 1;
	}
	@media (min-width: 760px) {
		.liste {
			grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
			gap: var(--abstand-4);
		}
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.teil {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.ueberzeile {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	/* Karte mit Zeilen: Rand statt Schatten, Zeilen mit 4 px Abstand. */
	.karte.zeilen {
		list-style: none;
		margin: 0;
		padding: var(--abstand-2);
		gap: var(--abstand-1);
		border: 1px solid var(--farbe-linie);
	}
	.zeilen > li {
		min-width: 0;
	}
	.vertretung-karte {
		gap: var(--abstand-3);
		border: 1px solid var(--farbe-linie);
	}
	.vk-worte {
		flex: 1;
	}
	/* Die Altarglocke wie in der Extra-Karte (64 px auf Petrol 50). */
	.glocke {
		flex: 0 0 64px;
		width: 64px;
		height: 64px;
		object-fit: contain;
		background: var(--farbe-petrol-50);
		border-radius: var(--radius-mittel);
	}
	.stand {
		display: flex;
	}
	.wer {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.wer li {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	/* Unten hinter einer Linie, wie `.kinder` in der Extra-Karte. */
	.fuss {
		list-style: none;
		margin: auto 0 0;
		padding: var(--abstand-3) 0 0;
		border-top: 1px solid var(--farbe-linie);
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-2);
	}

	.vk-kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.vk-worte {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
		/* Lange Wörter („Pfarrgottesdienst“) mit Trennstrich, nicht mitten im Wort. */
		overflow-wrap: break-word;
		hyphens: auto;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	.gd {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		padding: var(--abstand-1) 0;
		border-top: 1px solid var(--farbe-linie);
		min-width: 0;
	}
	.gd:first-child {
		border-top: none;
	}
	.gd-zeile {
		flex: 1;
		min-width: 0;
	}
	/* Knöpfe und Status am Handy unter dem Text, bündig mit ihm (Marke 48 + Abstände). */
	.gd-aktionen {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-2);
		padding: 0 var(--abstand-2) var(--abstand-2)
			calc(var(--einzug, 48px) + var(--abstand-3) + var(--abstand-2));
		min-width: 0;
	}
	@media (min-width: 600px) {
		.gd {
			flex-direction: row;
			align-items: center;
		}
		.gd-aktionen {
			align-items: flex-end;
			padding: 0 var(--abstand-2) 0 0;
			max-width: 50%;
		}
	}
	.gd-mini {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
		min-width: 0;
	}
	/* Feiertage wie am Papierplan rot hervorgehoben. */
	.feiertag-karte h2 {
		color: var(--farbe-wappen-rot);
	}
	.wer-wahl {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		margin-top: var(--abstand-3);
	}
	.wer-wahl label {
		font-size: 14px;
		font-weight: 700;
		color: var(--text-leise);
	}
	select {
		font: inherit;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		max-width: 100%;
	}
</style>
