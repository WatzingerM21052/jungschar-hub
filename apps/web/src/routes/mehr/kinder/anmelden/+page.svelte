<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { gruppenName } from '#lib/demo/gruppenNamen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { codeEinloesen, demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { KIND_NAME_MAX, codeAusEingabe, istGueltig } from '#lib/verwaltung/gruppen.ts';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { feiern } from '#lib/feier.svelte.ts';

	/*
	 * Kind hinzufügen (Paket 4, Spez. §4.1; bis B2 „Kind anmelden“): Eltern lösen entweder eine
	 * Einladung (verbindet sofort ein bekanntes Kind mit dem Konto) oder einen
	 * Gruppen-Code ein (braucht noch Vor-/Nachname und wartet danach auf die
	 * Bestätigung der Leitung). Welche Art der Code ist, zeigt sich erst beim
	 * Nachschlagen — darum erst das Feld, dann je nach Fund das Formular oder
	 * gleich die Weiterleitung.
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const istEltern = $derived(demo.rolle === 'eltern');

	type Schritt = 'code' | 'formular' | 'bestaetigt';
	let schritt = $state<Schritt>('code');
	let code = $state('');
	let codeFehler = $state<string>();

	let gruppenname = $state('');

	let vorname = $state('');
	let nachname = $state('');
	let geburtsdatum = $state('');
	let versuchtFormular = $state(false);

	const fehlerVorname = $derived(
		versuchtFormular && !vorname.trim() ? 'Bitte gib den Vornamen ein.' : undefined
	);
	const fehlerNachname = $derived(
		versuchtFormular && !nachname.trim() ? 'Bitte gib den Nachnamen ein.' : undefined
	);
	const fehlerDatum = $derived(
		versuchtFormular && geburtsdatum && geburtsdatum > heute
			? 'Das Geburtsdatum liegt in der Zukunft.'
			: undefined
	);

	function weiter() {
		// Nimmt auch den ganzen eingefügten Einladungs-Link an, nicht nur den Code.
		const norm = codeAusEingabe(code);
		if (!norm) {
			codeFehler = 'Dieser Code ist ungültig.';
			return;
		}

		// Einladung: Ob sie eingelöst, abgelaufen oder für dieses Konto nicht
		// gedacht ist, entscheidet allein `codeEinloesen` (die Reihenfolge der
		// Prüfungen dort ist Absicht, Paket 5b). Die Seite wertet nur das Ergebnis aus.
		const einladung = demo.einladungen.find((e) => e.code.toUpperCase() === norm);
		if (einladung) {
			const ergebnis = codeEinloesen(code, heute);
			if ('fehler' in ergebnis) {
				codeFehler =
					ergebnis.fehler === 'abgelaufen'
						? 'Dieser Code ist abgelaufen. Bitte frag die Leitung nach einem neuen.'
						: 'Dieser Code ist ungültig.';
				return;
			}
			if (ergebnis.art === 'einladung') {
				const kind = demo.kinder.find((k) => k.id === ergebnis.kindId);
				melden(`${kind?.vorname ?? 'Das Kind'} ist jetzt mit deinem Konto verbunden.`);
				goto(resolve('/mehr/kinder/[kind]', { kind: ergebnis.kindId }));
				return;
			}
			if (ergebnis.art === 'info') {
				// Paket 5d: Info-Link eines volljährigen Mitglieds. Nur zur lesenden
				// Sicht, nie zur vollen Seite eines eigenen Kindes.
				const kind = demo.kinder.find((k) => k.id === ergebnis.kindId);
				melden(
					`Ihr seid jetzt mit ${kind?.vorname ?? 'dem Mitglied'} verbunden und werdet informiert.`
				);
				goto(resolve('/mehr/kinder/info/[kind]', { kind: ergebnis.kindId }));
				return;
			}
			codeFehler = 'Dieser Code ist ungültig.';
			return;
		}

		const gruppenCode = demo.gruppenCodes.find((c) => c.code.toUpperCase() === norm);
		if (gruppenCode) {
			if (!istGueltig(gruppenCode.erstellt, heute)) {
				codeFehler = 'Dieser Code ist abgelaufen. Bitte frag die Leitung nach einem neuen.';
				return;
			}
			gruppenname = gruppenName(gruppenCode.gruppeId);
			codeFehler = undefined;
			schritt = 'formular';
			return;
		}

		codeFehler = 'Dieser Code ist ungültig.';
	}

	/** Zurück zum Code-Feld, z. B. wenn der Code zwischen den Schritten abgelaufen ist. */
	function zumCodeZurueck(fehler?: string) {
		schritt = 'code';
		codeFehler = fehler;
	}

	/** Für die Rückmeldung am Knopf: Passt alles, damit die Anmeldung rausgeht? */
	function anmeldungVollstaendig() {
		return !!vorname.trim() && !!nachname.trim() && !(geburtsdatum && geburtsdatum > heute);
	}

	function abschicken() {
		versuchtFormular = true;
		if (fehlerVorname) {
			document.getElementById('anmelden-vorname')?.focus();
			return;
		}
		if (fehlerNachname) {
			document.getElementById('anmelden-nachname')?.focus();
			return;
		}
		if (fehlerDatum) {
			document.getElementById('anmelden-geburtsdatum')?.focus();
			return;
		}
		const ergebnis = codeEinloesen(code, heute, {
			vorname,
			nachname,
			geburtsdatum: geburtsdatum || undefined
		});
		if ('fehler' in ergebnis) {
			// Der Gruppen-Code ist zwischen den Schritten abgelaufen oder wurde erneuert.
			zumCodeZurueck(
				ergebnis.fehler === 'abgelaufen'
					? 'Dieser Code ist abgelaufen. Bitte frag die Leitung nach einem neuen.'
					: 'Dieser Code ist ungültig.'
			);
			return;
		}
		if (ergebnis.art === 'anmeldung') {
			schritt = 'bestaetigt';
			feiern();
		}
	}
</script>

<svelte:head><title>{wortschatz.kindHinzufuegen.name} · Jungschar-Hub</title></svelte:head>

{#if !istEltern}
	<SeitenKopf titel={wortschatz.kindHinzufuegen.name} />
	<Leer bild="wegweiser" titel="Nur für Eltern." text="Diese Seite gibt es nur für Elternkonten." />
{:else}
	<a class="zurueck" href={resolve('/mehr/kinder')}
		><Icon name="arrow-left" groesse="1em" /> Meine Kinder</a
	>
	<SeitenKopf titel={wortschatz.kindHinzufuegen.name} untertitel="mit Code der Gruppenleitung" />

	{#if schritt === 'code'}
		<form
			class="formular"
			onsubmit={(e) => {
				e.preventDefault();
				weiter();
			}}
		>
			<Feld id="anmelden-code" label="Code oder Einladung" pflicht fehler={codeFehler}>
				{#snippet children(a)}
					<input
						{...a}
						type="text"
						autocomplete="off"
						placeholder="z. B. FUCHS-4821"
						bind:value={code}
					/>
				{/snippet}
			</Feld>
			<div class="code-hilfe">
				<span>Den Code bekommst du von der Gruppenleitung</span>
				<Erklaerung begriff="code" />
			</div>
			<div class="aktion"><Knopf variante="haupt" type="submit">Weiter</Knopf></div>
		</form>
	{:else if schritt === 'formular'}
		<form
			class="formular"
			onsubmit={(e) => {
				e.preventDefault();
				abschicken();
			}}
		>
			<p class="erklaerung">
				Für die Gruppe {gruppenname}. Die Leitung bestätigt die Anmeldung danach.
			</p>
			<Feld id="anmelden-vorname" label="Vorname" pflicht fehler={fehlerVorname}>
				{#snippet children(a)}
					<input
						{...a}
						type="text"
						autocomplete="off"
						maxlength={KIND_NAME_MAX}
						bind:value={vorname}
					/>
				{/snippet}
			</Feld>
			<Feld id="anmelden-nachname" label="Nachname" pflicht fehler={fehlerNachname}>
				{#snippet children(a)}
					<input
						{...a}
						type="text"
						autocomplete="off"
						maxlength={KIND_NAME_MAX}
						bind:value={nachname}
					/>
				{/snippet}
			</Feld>
			<Feld id="anmelden-geburtsdatum" label="Geburtsdatum" fehler={fehlerDatum}>
				{#snippet children(a)}
					<input {...a} type="date" max={heute} bind:value={geburtsdatum} />
				{/snippet}
			</Feld>
			<div class="aktion">
				<ErfolgKnopf
					art="senden"
					ansage="Anmeldung abgeschickt"
					pruefen={anmeldungVollstaendig}
					onaktion={abschicken}
					variante="haupt"
					type="submit">Anmeldung abschicken</ErfolgKnopf
				>
				<Knopf variante="leise" type="button" onclick={() => zumCodeZurueck()}>Zurück</Knopf>
			</div>
		</form>
	{:else}
		<div class="bestaetigung" role="status">
			<strong>Anmeldung unterwegs</strong>
			<p>
				Die Leitung der Gruppe {gruppenname} bestätigt die Anmeldung. Bis dahin sieht niemand außer dir
				die Daten.
			</p>
			<div class="aktion">
				<Knopf onclick={() => goto(resolve('/mehr/kinder'))}>Zur Übersicht</Knopf>
			</div>
		</div>
	{/if}
{/if}

<style>
	.zurueck {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		font-weight: 700;
		text-decoration: none;
		margin-bottom: var(--abstand-1);
	}
	.formular {
		display: grid;
		gap: var(--abstand-4);
		max-width: 420px;
	}
	.erklaerung {
		margin: 0;
		color: var(--text-leise);
	}
	.aktion {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.code-hilfe {
		margin: 0;
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.bestaetigung {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		max-width: 420px;
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		box-shadow: inset 0 0 0 2px var(--akzent-hell);
	}
	.bestaetigung p {
		margin: 0;
		color: var(--text-leise);
		line-height: 1.5;
	}
</style>
