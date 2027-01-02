<script lang="ts">
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import FotoZustimmungWahl from '#lib/components/meinkind/FotoZustimmungWahl.svelte';
	import KindLoeschenDialog from '#lib/components/verwaltung/KindLoeschenDialog.svelte';
	import { rechtFehlt } from '#lib/echt/offen.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Antwort } from '#lib/testraum/konto.ts';
	import {
		absageText,
		fotosVomZettel,
		gruppeSetzen,
		name,
		nameAendern,
		sperren,
		type Bestand,
		type EchtesKind
	} from '#lib/testraum/kinder.ts';
	import KindNamen from './KindNamen.svelte';

	/* Ein Kind am Server verwalten: dieselben Dialoge in der Kinderliste und am Stammblatt. */
	let {
		daten,
		verwaltet,
		laden
	}: {
		daten: Bestand;
		/** Admin oder Verantwortliche in einer starken Sitzung. */
		verwaltet: boolean;
		laden: () => Promise<void>;
	} = $props();

	const gruppen = $derived(daten.gruppen.filter((g) => g.leitung));
	const darf = $derived({
		aufnehmen: !rechtFehlt('aufnehmen'),
		stammblatt: !rechtFehlt('stammblatt'),
		wechsel: !rechtFehlt('wechsel'),
		herausnehmen: !rechtFehlt('herausnehmen')
	});
	/** Dazugeben und herausnehmen sind zwei Rechte: Es zählt, ob das Kind schon in der Gruppe ist. */
	const gruppeFest = (id: string) =>
		kind?.gruppen.includes(id) ? !darf.herausnehmen : !darf.wechsel;

	async function absage(e: Antwort<unknown>) {
		if (e.art === 'inzwischen-geaendert' || e.art === 'nicht-gefunden') await laden();
		return absageText(e);
	}
	async function fertig(text: string) {
		melden(text);
		await laden();
	}

	let felder = $state<KindNamen>();
	let vorname = $state('');
	let nachname = $state('');
	let kind = $state<EchtesKind>();
	let verwaltenOffen = $state(false);
	const nurAnsehen = $derived(!darf.stammblatt && gruppen.every((g) => gruppeFest(g.id)));
	let dabei = $state<string[]>([]);
	export function verwalten(k: EchtesKind) {
		kind = k;
		({ vorname, nachname } = k);
		dabei = [...k.gruppen];
		felder?.zuruecksetzen();
		verwaltenOffen = true;
	}
	async function verwaltenSenden() {
		const k = kind;
		if (!k) return;
		if (darf.stammblatt && (vorname.trim() !== k.vorname || nachname.trim() !== k.nachname)) {
			const e = await nameAendern({ id: k.id, stand: k.stand, vorname, nachname });
			if (e.art !== 'ok') return absage(e);
			kind = { ...k, vorname: vorname.trim(), nachname: nachname.trim(), stand: e.daten.stand };
		}
		// Erst dazugeben, dann herausnehmen: Sonst fiele das Kind dazwischen aus der eigenen Zuständigkeit.
		const wechsel = gruppen
			.map((g) => ({ id: g.id, jetzt: dabei.includes(g.id), vorher: k.gruppen.includes(g.id) }))
			.filter((g) => g.jetzt !== g.vorher)
			.sort((a, b) => Number(b.jetzt) - Number(a.jetzt));
		for (const g of wechsel) {
			const e = await gruppeSetzen(k.id, g.id, g.jetzt);
			if (e.art !== 'ok') {
				await laden();
				return absageText(e);
			}
		}
		await fertig('Gespeichert.');
	}

	/* Ohne verbundene Eltern: die Foto-Zustimmung vom unterschriebenen Zettel. */
	let zettelOffen = $state(false);
	let zettelJa = $state(false);
	let zettelText = $state('');
	function zettelOeffnen(k: EchtesKind) {
		verwaltenOffen = false;
		zettelJa = k.fotos.seiten.eltern?.zugestimmt ?? false;
		zettelText = k.fotos.seiten.eltern?.anmerkung ?? '';
		zettelOffen = true;
	}
	async function zettelSenden() {
		if (!kind) return;
		const e = await fotosVomZettel(kind.id, zettelJa, zettelJa ? zettelText.trim() : '');
		if (e.art !== 'ok') return absage(e);
		await fertig('Gespeichert.');
	}

	/** Nur für die Verwaltung, danach liegt das Kind im Papierkorb. */
	let loeschDialog = $state<KindLoeschenDialog>();
	export const loeschen = (k: EchtesKind) => void loeschDialog?.oeffnen(k);
	let wegOffen = $state(false);
	export async function statusSetzen(k: EchtesKind, gesperrt: boolean) {
		const e = await sperren({ id: k.id, stand: k.stand, gesperrt });
		if (e.art !== 'ok') return absage(e);
		await fertig(
			gesperrt ? `${k.vorname} ist nicht mehr dabei.` : `${k.vorname} ist wieder dabei.`
		);
	}
</script>

<Bestaetigung
	bind:offen={verwaltenOffen}
	titel={kind ? name(kind) : ''}
	bestaetigenText={nurAnsehen ? 'Fertig' : 'Speichern'}
	abbrechen={!nurAnsehen}
	pruefen={nurAnsehen ? undefined : () => !darf.stammblatt || !!felder?.pruefen()}
	absenden={nurAnsehen ? undefined : verwaltenSenden}
>
	<div class="formular">
		{#if darf.stammblatt}<KindNamen
				bind:this={felder}
				id="verwalten"
				bind:vorname
				bind:nachname
			/>{/if}
		<fieldset>
			<legend>Gruppen</legend>
			{#each gruppen as g (g.id)}
				<label class="haken">
					<input type="checkbox" value={g.id} disabled={gruppeFest(g.id)} bind:group={dabei} />
					<span>{g.name}</span>
					{#if gruppeFest(g.id)}<Icon name="lock" groesse={14} />{/if}
				</label>
			{/each}
		</fieldset>
		<div class="knoepfe">
			{#if kind?.gruppen.length && darf.aufnehmen}
				<a class="weg" href="{resolve('/konto/einladen')}?kind={kind.id}">Eltern einladen</a>
			{/if}
			{#if verwaltet && kind}
				<a class="weg" href="{resolve('/leitung/verwaltung/protokoll')}?kind={kind.id}"
					>Protokoll ansehen</a
				>
			{/if}
			{#if kind?.fotos.aufPapier && darf.stammblatt}
				<Knopf onclick={() => kind && zettelOeffnen(kind)}>Foto-Zustimmung vom Zettel</Knopf>
			{/if}
			{#if darf.herausnehmen}
				<Knopf
					variante="gefahr"
					onclick={() => {
						verwaltenOffen = false;
						wegOffen = true;
					}}>Nicht mehr dabei</Knopf
				>
			{/if}
			{#if verwaltet}
				<Knopf
					variante="gefahr"
					onclick={() => {
						verwaltenOffen = false;
						if (kind) loeschen(kind);
					}}>Löschen…</Knopf
				>
			{/if}
		</div>
	</div>
</Bestaetigung>

{#if verwaltet}<KindLoeschenDialog bind:this={loeschDialog} onfertig={laden} />{/if}

<Bestaetigung
	bind:offen={zettelOffen}
	groesse="mittel"
	titel="Fotos von {kind?.vorname}"
	erklaerung="Trag ein, was die Eltern unterschrieben haben, und heb den Zettel auf."
	bestaetigenText="Speichern"
	absenden={zettelSenden}
>
	{#if kind}
		<FotoZustimmungWahl
			bind:zugestimmt={zettelJa}
			bind:anmerkung={zettelText}
			wer="eltern"
			vorname={kind.vorname}
		/>
	{/if}
</Bestaetigung>

<Bestaetigung
	bind:offen={wegOffen}
	titel="{kind?.vorname} ist nicht mehr dabei?"
	bestaetigenText="Nicht mehr dabei"
	gefaehrlich
	absenden={async () => (kind ? statusSetzen(kind, true) : undefined)}
>
	Nur die Verantwortlichen sehen {kind?.vorname} dann noch und können das zurücknehmen. Gelöscht wird
	nichts.
</Bestaetigung>

<style>
	.formular {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	legend {
		padding: 0;
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	fieldset {
		margin: 0;
		padding: 0;
		border: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--abstand-4);
	}
	.haken {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		color: var(--text);
	}
	.haken:has(:disabled) {
		color: var(--text-leise);
	}
	.haken input {
		width: 22px;
		height: 22px;
		accent-color: var(--akzent);
	}
	.weg {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-knopf);
		background: var(--akzent-hell);
		color: var(--akzent-dunkel);
		font-weight: 700;
		text-decoration: none;
	}
</style>
