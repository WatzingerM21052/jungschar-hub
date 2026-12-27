<script lang="ts">
	import { zeitraumText } from '#lib/aktionDatum.ts';
	import { aktionsMotive, type AktionsMotiv } from '#lib/aktionsMotive.ts';
	import { istEigenesBild, type EigenesBild } from '#lib/eigenesBild.ts';
	import { aktionsVorlagen, albumBild } from '#lib/bilder.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import BildAuswahl from '#lib/components/bild/BildAuswahl.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import KachelWahl from '#lib/components/KachelWahl.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { SICHT_ICON } from '#lib/components/galerie/sichtbarkeit.ts';
	import { alleAktionen } from '#lib/demo/aktionenJetzt.svelte.ts';
	import type { Album, Sichtbarkeit } from '#lib/demo/galerie.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import {
		aendern,
		albumDaten,
		anlegen,
		brauchtAktion,
		waehlbareStufen
	} from '#lib/galerie.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Album anlegen oder bearbeiten (Entscheidung 0024). Wer eine Aktion wählt,
	 * bekommt Name, Datum und Titelbild von dort, solange nichts Eigenes dasteht.
	 */
	let {
		offen = $bindable(false),
		album,
		stufe
	}: {
		offen?: boolean;
		/** Vorhanden: bearbeiten, sonst neu anlegen. */
		album?: Album;
		/** Mit dieser Sichtbarkeit öffnen statt mit der bisherigen. */
		stufe?: Sichtbarkeit;
	} = $props();

	const uid = $props.id();
	const heute = demoStichtag(tagSchluessel(new Date()));
	const leer = () => ({
		titel: '',
		tag: heute,
		aktion: '',
		sichtbarkeit: 'jungschar' as Sichtbarkeit,
		bild: 'wandern' as AktionsMotiv | EigenesBild
	});
	let form = $state(leer());
	let neueId = '';
	let gesendet = $state(false);

	// Meist geht es um die letzte Aktion: Vergangenes zuerst, dann was noch kommt.
	const hatBegonnen = (a: { beginn: string }) => a.beginn.slice(0, 10) <= heute;
	const aktionen = $derived([
		...alleAktionen().filter(hatBegonnen).toReversed(),
		...alleAktionen().filter((a) => !hatBegonnen(a))
	]);
	const fehler = $derived({
		titel: gesendet && !form.titel.trim() ? 'Das Album braucht einen Namen.' : undefined,
		tag: gesendet && !form.tag ? 'Von wann ist das Album?' : undefined,
		aktion:
			gesendet && brauchtAktion(form.sichtbarkeit, form.aktion)
				? 'Wähle die Aktion. Nur so ist klar, wer dabei war.'
				: undefined
	});

	// Beim Öffnen mit den Werten des Albums (oder leer) füllen.
	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) {
			neueId = crypto.randomUUID();
			// Mit vorgegebener Sichtbarkeit fehlt noch die Aktion: gleich zeigen.
			gesendet = !!stufe;
			form = leer();
			if (album) {
				const d = albumDaten(album);
				const cover = albumBild(album);
				form = {
					titel: d.titel,
					tag: d.tag,
					aktion: aktionen.some((a) => a.id === d.aktion) ? d.aktion! : '',
					sichtbarkeit: stufe ?? d.sichtbarkeit,
					bild: istEigenesBild(cover)
						? cover
						: (aktionsMotive.find((m) => cover === `bilder/${m.datei}.svg`)?.id ?? 'baden')
				};
			}
		}
		warOffen = offen;
	});

	function aktionWaehlen(id: string) {
		const vorher = aktionen.find((a) => a.id === form.aktion);
		const neu = aktionen.find((a) => a.id === id);
		form.aktion = id;
		if (!neu || album) return;
		if (!form.titel.trim() || form.titel === vorher?.titel) form.titel = neu.titel;
		form.tag = neu.beginn.slice(0, 10);
		form.bild = neu.motiv ?? 'wandern';
	}
	function pruefen() {
		gesendet = true;
		return (
			!!form.titel.trim() &&
			!!form.tag &&
			!brauchtAktion(form.sichtbarkeit, form.aktion || undefined)
		);
	}
	async function speichern(): Promise<string | undefined> {
		const daten = { ...form, titel: form.titel.trim(), aktion: form.aktion || undefined };
		const e = album ? await aendern(album, daten) : await anlegen(daten, neueId);
		if (e.fehler !== undefined) return e.fehler;
		melden(
			album ? 'Album geändert.' : `Album „${daten.titel}“ angelegt.`,
			e.umkehr ? { rueckgaengig: e.umkehr } : {}
		);
	}
</script>

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="galerie"
	titel={album ? 'Album bearbeiten' : 'Neues Album'}
	bestaetigenText={album ? 'Speichern' : 'Anlegen'}
	rueckmeldung="speichern"
	{pruefen}
	absenden={speichern}
>
	<div class="formular">
		<Feld
			id="album-aktion-{uid}"
			label="Zu welcher Aktion?"
			pflicht={brauchtAktion(form.sichtbarkeit)}
			fehler={fehler.aktion}
		>
			{#snippet children(a)}
				<Klappwahl
					{...a}
					art="feld"
					wert={form.aktion}
					optionen={[
						{ wert: '', text: 'Ohne Aktion' },
						...aktionen.map((x) => ({ wert: x.id, text: `${x.titel} · ${zeitraumText(x)}` }))
					]}
					onwahl={aktionWaehlen}
				/>
			{/snippet}
		</Feld>
		<div class="zwei">
			<Feld id="album-titel-{uid}" label="Name" pflicht fehler={fehler.titel}>
				{#snippet children(a)}
					<input {...a} type="text" maxlength="50" bind:value={form.titel} autocomplete="off" />
				{/snippet}
			</Feld>
			<Feld id="album-tag-{uid}" label="Datum" pflicht fehler={fehler.tag}>
				{#snippet children(a)}
					<input {...a} type="date" bind:value={form.tag} />
				{/snippet}
			</Feld>
		</div>
		{#if !album || stufe}
			<KachelWahl
				bezeichnung="Wer darf es sehen?"
				bind:wert={form.sichtbarkeit}
				optionen={waehlbareStufen()
					.filter((s) => s.id !== 'oeffentlich')
					.map((s) => ({ wert: s.id, text: s.titel, icon: SICHT_ICON[s.id] }))}
			/>
		{/if}
		<div class="bild">
			<span class="ueberschrift">Titelbild</span>
			<BildAuswahl bind:wert={form.bild} vorlagen={aktionsVorlagen()} bezeichnung="Titelbild" />
		</div>
	</div>
</Bestaetigung>

<style>
	.formular {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
	}
	.zwei {
		display: grid;
		grid-template-columns: 2fr 1fr;
		gap: var(--abstand-3);
	}
	.ueberschrift {
		display: block;
		margin-bottom: var(--abstand-2);
		font-weight: 700;
	}
	@media (max-width: 639px) {
		.zwei {
			grid-template-columns: 1fr;
		}
	}
</style>
