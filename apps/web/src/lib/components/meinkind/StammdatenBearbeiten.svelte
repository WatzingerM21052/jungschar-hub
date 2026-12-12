<script lang="ts">
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { kindBearbeiten, type KindBearbeitenEingabe } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';

	/*
	 * Stammdaten der Familie bearbeiten (Paket 4): Rufname, Geburtsdatum,
	 * T-Shirt. Gearbeitet wird an einem Entwurf, gespeichert nur über
	 * `kindBearbeiten` (prüft Rechte und Eingaben).
	 */
	let { kind, stichtag }: { kind: Kind; stichtag: string } = $props();

	const groessen = ['104', '116', '128', '140', '152', '164', 'XS', 'S', 'M', 'L', 'XL'];

	let offen = $state(false);
	let rufname = $state('');
	let geburtsdatum = $state('');
	let tshirt = $state('');
	let versucht = $state(false);

	const auswahl = $derived(
		kind.tshirt && !groessen.includes(kind.tshirt) ? [kind.tshirt, ...groessen] : groessen
	);
	const datumFehler = $derived.by(() => {
		if (!versucht) return undefined;
		if (!geburtsdatum) return kind.geburtsdatum ? 'Bitte gib das Geburtsdatum an.' : undefined;
		if (geburtsdatum > stichtag) return 'Das Geburtsdatum liegt in der Zukunft.';
		return undefined;
	});

	function oeffnen() {
		rufname = kind.rufname ?? '';
		geburtsdatum = kind.geburtsdatum ?? '';
		tshirt = kind.tshirt ?? '';
		versucht = false;
		offen = true;
	}

	function pruefen(): boolean {
		versucht = true;
		if (!datumFehler) return true;
		document.getElementById(`geburtsdatum-${kind.id}`)?.focus();
		return false;
	}

	function speichern() {
		const eingabe: KindBearbeitenEingabe = {
			rufname: rufname.trim() || undefined,
			tshirt: tshirt || undefined
		};
		if (geburtsdatum) eingabe.geburtsdatum = geburtsdatum;
		melden(
			kindBearbeiten(kind.id, eingabe, stichtag) ? 'Stammdaten gespeichert.' : 'Nichts geändert.'
		);
	}
</script>

<Knopf onclick={oeffnen} aria-label="Stammdaten bearbeiten">Bearbeiten</Knopf>

<Bestaetigung
	bind:offen
	rueckmeldung="karte"
	titel="Stammdaten von {kind.vorname}"
	bestaetigenText="Speichern"
	{pruefen}
	onbestaetigen={speichern}
>
	<div class="formular">
		<Feld
			id="rufname-{kind.id}"
			label="Rufname"
			hilfe="So nennen wir {kind.vorname} in der Gruppe."
		>
			{#snippet children(a)}
				<input {...a} type="text" autocomplete="nickname" maxlength="40" bind:value={rufname} />
			{/snippet}
		</Feld>
		<Feld
			id="geburtsdatum-{kind.id}"
			label="Geburtsdatum"
			pflicht={!!kind.geburtsdatum}
			fehler={datumFehler}
		>
			{#snippet children(a)}
				<input {...a} type="date" max={stichtag} bind:value={geburtsdatum} />
			{/snippet}
		</Feld>
		<Feld id="tshirt-{kind.id}" label="T-Shirt-Größe">
			{#snippet children(a)}
				<Klappwahl
					{...a}
					art="feld"
					wert={tshirt}
					optionen={[
						{ wert: '', text: 'Keine Angabe' },
						...auswahl.map((g) => ({ wert: g, text: g }))
					]}
					onwahl={(w) => (tshirt = w as typeof tshirt)}
				/>
			{/snippet}
		</Feld>
	</div>
</Bestaetigung>

<style>
	.formular {
		display: grid;
		gap: var(--abstand-3);
		color: var(--text);
	}
</style>
