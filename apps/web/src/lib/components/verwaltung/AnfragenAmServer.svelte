<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { ablaufText, zumSelbenKind } from '#lib/testraum/anfragen.ts';
	import { anfrageBeantworten, ROLLE_TEXT, type Uebersicht } from '#lib/testraum/einladungen.ts';
	import { name as kindName, type EchtesKind } from '#lib/testraum/kinder.ts';
	import { fehlerText } from '#lib/testraum/konto.ts';
	import { alterAm } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Anfragen über den Gruppen-Code bestätigen oder ablehnen (Entscheidung 0010).
	 * Steht unter „Einladen“ und in der Verwaltung.
	 */
	let {
		daten,
		kinder,
		laden
	}: {
		daten: Uebersicht;
		/** Aktive Kinder aus den Gruppen, die diese Person leitet. */
		kinder: EchtesKind[];
		laden: () => Promise<void>;
	} = $props();

	type Anfrage = Uebersicht['anfragen'][number];
	/** Führt aus, lädt neu und sagt, was passiert ist. */
	async function tun(was: ReturnType<typeof anfrageBeantworten>, erfolg: string) {
		const e = await was;
		melden(e.art === 'ok' ? erfolg : fehlerText(e));
		await laden();
	}
	const gruppenname = (id: string) => daten.gruppen.find((g) => g.id === id)?.name ?? '';
	const klein = (t: string) => t.toLocaleLowerCase('de');
	const wer = (a: Anfrage) => `${a.vorname} ${a.nachname}`.trim();
	const heute = tagSchluessel(new Date());
	const alter = (a: Anfrage) => (a.geburtsdatum ? alterAm(a.geburtsdatum, heute) : undefined);
	const geboren = (tag: string) =>
		new Date(`${tag}T12:00`).toLocaleDateString('de-AT', {
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		});
	let bestaetigen = $state<Anfrage>();
	let bestaetigenOffen = $state(false);
	let zuKind = $state('');
	/** Die Leitung kennt das Kind schon mit einem anderen Geburtsdatum. */
	const anderesDatum = $derived(
		bestaetigen?.geburtsdatum
			? kinder.find(
					(k) => k.id === zuKind && k.geburtsdatum && k.geburtsdatum !== bestaetigen!.geburtsdatum
				)?.geburtsdatum
			: undefined
	);
	/** Bestätigen verbindet das Konto mit einem Kind: neu anlegen oder ausdrücklich eines wählen. */
	const NEU = 'neu';
	const ausGruppe = $derived(
		kinder.filter((k) => bestaetigen && k.gruppen.includes(bestaetigen.gruppe))
	);
	const weitereZu = $derived(bestaetigen ? zumSelbenKind(bestaetigen, daten.anfragen) : []);
	const gleicherName = (a: Anfrage) =>
		kinder.some((k) => k.gruppen.includes(a.gruppe) && klein(kindName(k)) === klein(wer(a)));
	function bestaetigenOeffnen(a: Anfrage) {
		bestaetigen = a;
		// Gibt es den Namen schon, wählt die Leitung selbst: Die Verknüpfung öffnet die Notfallkarte.
		zuKind = wer(a) && !gleicherName(a) ? NEU : '';
		bestaetigenOffen = true;
	}
	async function bestaetigenSenden() {
		if (!bestaetigen) return;
		if (!zuKind) return 'Bitte wähle, um welches Kind es geht.';
		const e = await anfrageBeantworten(bestaetigen.id, true, zuKind === NEU ? undefined : zuKind);
		if (e.art !== 'ok') return fehlerText(e);
		melden('Bestätigt.');
		await laden();
	}

	let ablehnen = $state<Anfrage>();
	let ablehnenOffen = $state(false);
</script>

<ul class="liste">
	{#each daten.anfragen as a (a.id)}
		{@const weitere = zumSelbenKind(a, daten.anfragen)}
		{@const ablauf = ablaufText(a.erstellt)}
		<li>
			<div class="inhalt">
				<strong>{a.name}</strong>
				<span class="leise">{a.email}</span>
				<span class="leise"
					>{a.art === 'eltern' && wer(a) ? `Elternteil von ${wer(a)}` : ROLLE_TEXT[a.art]}, {gruppenname(
						a.gruppe
					)}{a.geburtsdatum ? `, ${alter(a)} Jahre` : ''}</span
				>
				{#if weitere.length}
					<span class="auch"
						><Icon name="users" groesse={16} /> Auch angefragt von {weitere
							.map((x) => x.name)
							.join(', ')}</span
					>
				{/if}
				{#if ablauf}
					<span class="auch"><Icon name="clock" groesse={16} /> {ablauf}</span>
				{/if}
			</div>
			{#if !daten.entzogen?.includes('aufnehmen')}
				<div class="knoepfe">
					<Knopf
						aria-label="Ablehnen: {a.name}{wer(a) ? ` für ${wer(a)}` : ''}"
						onclick={() => {
							ablehnen = a;
							ablehnenOffen = true;
						}}>Ablehnen</Knopf
					>
					<Knopf
						variante="haupt"
						aria-label="Bestätigen: {a.name}{wer(a) ? ` für ${wer(a)}` : ''}"
						onclick={() => bestaetigenOeffnen(a)}>Bestätigen</Knopf
					>
				</div>
			{/if}
		</li>
	{/each}
</ul>

<Bestaetigung
	bind:offen={ablehnenOffen}
	titel="Anfrage ablehnen?"
	bestaetigenText="Ablehnen"
	gefaehrlich
	onbestaetigen={() => {
		if (ablehnen) void tun(anfrageBeantworten(ablehnen.id, false), 'Abgelehnt.');
	}}
>
	Hat {ablehnen?.name} sonst keine Rolle und kein verbundenes Kind, wird das Konto gleich gelöscht.
</Bestaetigung>

<Bestaetigung
	bind:offen={bestaetigenOffen}
	titel="Anfrage bestätigen"
	bestaetigenText="Bestätigen"
	absenden={bestaetigenSenden}
>
	{#if bestaetigen}
		<div class="waehlen">
			<p>
				<strong>{bestaetigen.name}</strong> sieht danach {bestaetigen.art === 'eltern'
					? 'Daten und Notfallkarte des Kindes'
					: 'die eigenen Daten und die eigene Notfallkarte'}. Bestätige nur, wenn du die Person
				kennst.
			</p>
			<div class="feld">
				<label for="zu-kind">{bestaetigen.art === 'eltern' ? 'Kind' : 'Mitglied'}</label>
				<Klappwahl
					id="zu-kind"
					art="feld"
					platzhalter="Bitte wählen"
					wert={zuKind}
					optionen={[
						...(wer(bestaetigen) ? [{ wert: NEU, text: `Neu anlegen: ${wer(bestaetigen)}` }] : []),
						...ausGruppe.map((k) => ({ wert: k.id, text: `Gibt es schon: ${kindName(k)}` }))
					]}
					onwahl={(w) => (zuKind = w)}
				/>
			</div>
			{#if bestaetigen.geburtsdatum}
				<p>
					Geboren am {geboren(bestaetigen.geburtsdatum)}, also {alter(bestaetigen)} Jahre. Das hat die
					Person selbst angegeben.
					{#if (alter(bestaetigen) ?? 0) >= 18 && !anderesDatum}Ab 18 entscheidet sie allein,
						verbundene Eltern sehen dann nichts mehr.{/if}
				</p>
			{/if}
			{#if anderesDatum}
				<p class="warnung">
					Bei diesem Mitglied steht der {geboren(anderesDatum)}. Das bleibt so. Frag im Zweifel
					nach.
				</p>
			{/if}
			{#if weitereZu.length}
				<p class="leise">
					Zu diesem Namen gibt es noch eine Anfrage von {weitereZu.map((x) => x.name).join(', ')}.
					Ist es dasselbe Kind, wähl es dort danach unter „Gibt es schon“ aus.
				</p>
			{/if}
			{#if gleicherName(bestaetigen)}
				<p class="leise">Diesen Namen gibt es in der Gruppe schon. Ist es dieselbe Person?</p>
			{/if}
		</div>
	{/if}
</Bestaetigung>

<style>
	p {
		margin: 0;
		line-height: 1.5;
	}
	.auch {
		display: flex;
		align-items: flex-start;
		gap: 6px;
		font-size: var(--text-mittel);
		font-weight: 700;
		line-height: 1.45;
		overflow-wrap: anywhere;
	}
	.auch :global(svg) {
		flex: none;
		margin-top: 0.2em;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
		line-height: 1.45;
		overflow-wrap: anywhere;
	}
	.warnung {
		color: var(--warnung);
		font-weight: 700;
	}
	.waehlen {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.feld {
		width: 100%;
	}
	.feld label {
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		width: 100%;
	}
	.liste li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		padding: var(--abstand-3) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.liste li:first-child {
		border-top: none;
	}
	.inhalt {
		flex: 1 1 220px;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.inhalt strong {
		overflow-wrap: anywhere;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
</style>
