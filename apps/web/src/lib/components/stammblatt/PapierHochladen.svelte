<script lang="ts" module>
	import type { PapierArt } from '#lib/verwaltung/modell.ts';

	/** Die drei Zustimmungen, die eine Papier-Erklärung erfüllen kann, mit Namen. */
	export const papierArten: { id: PapierArt; text: string }[] = [
		{ id: 'datenschutz', text: 'Datenschutzinfo' },
		{ id: 'gesundheit', text: 'Gesundheitsdaten' },
		{ id: 'fotos', text: 'Fotos' }
	];
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import FotoPunkteWahl from '#lib/components/meinkind/FotoPunkteWahl.svelte';
	import { papierErsetzen, papierHochladen } from '#lib/demo/papierAktionen.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { fotosBereinigt } from '#lib/verwaltung/fotos.ts';
	import type { FotoPunkt, Kind, PapierNachweis } from '#lib/verwaltung/modell.ts';
	import { papierDateiFehler, papierVorWiderruf } from '#lib/verwaltung/papier.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Unterschriebene Papier-Erklärung hochladen oder ersetzen (Paket 5b Task 5,
	 * Spez. §4.4). Testversion: Gemerkt werden nur Name, Typ und Größe der
	 * Datei, nie die Datei selbst. Mit `nachweis` ersetzt der Dialog diesen
	 * Nachweis, die Art steht dann fest. Bei „Fotos“ (Design-Runde D2) wird
	 * angehakt, was auf dem Papier steht: dieselben sieben Punkte wie im
	 * Foto-Dialog, mindestens F1.
	 */
	let {
		kind,
		stichtag,
		offen = $bindable(false),
		nachweis
	}: {
		kind: Kind;
		stichtag: string;
		offen?: boolean;
		/** Zu ersetzender Nachweis; ohne ihn ist es ein neuer Upload. */
		nachweis?: PapierNachweis;
	} = $props();

	const uid = $props.id();
	// Manche Browser kennen den Typ von HEIC-Fotos nicht und liefern ihn leer.
	const typNachEndung: Record<string, string> = {
		pdf: 'application/pdf',
		jpg: 'image/jpeg',
		jpeg: 'image/jpeg',
		png: 'image/png',
		heic: 'image/heic'
	};

	let art = $state<PapierArt | ''>('');
	let fotoPunkte = $state<FotoPunkt[]>([]);
	let datum = $state('');
	let datei = $state<{ name: string; typ: string; groesse: number } | undefined>();
	let versucht = $state(false);
	let dateiFeld = $state<HTMLInputElement>();

	// Bei jedem Öffnen frisch anfangen.
	$effect.pre(() => {
		if (!offen) return;
		const n = nachweis;
		untrack(() => {
			art = n?.art ?? '';
			// Ältere Nachweise ohne Punkte hießen „Fotos ja“ = F1 + F2 (Übernahme).
			fotoPunkte = n?.art === 'fotos' ? [...(n.fotoPunkte ?? ['F1', 'F2'])] : [];
			datum = n?.datum ?? '';
			datei = undefined;
			versucht = false;
			if (dateiFeld) dateiFeld.value = '';
		});
	});

	const artFehler = $derived(
		versucht && !art ? 'Bitte wähle, wofür die Erklärung gilt.' : undefined
	);
	const istFotos = $derived((nachweis?.art ?? art) === 'fotos');
	const fotoFehler = $derived(
		versucht && istFotos && !fotosBereinigt(fotoPunkte).has('F1')
			? 'Bitte mindestens den ersten Punkt ankreuzen. Ohne ihn gilt die Erklärung nicht.'
			: undefined
	);
	const datumFehler = $derived.by(() => {
		if (!versucht) return undefined;
		if (!datum) return 'Bitte gib das Datum der Unterschrift an.';
		if (datum > stichtag) return 'Das Datum liegt in der Zukunft.';
		return undefined;
	});
	// Schutzregel (Paket 5d): Nach einem Widerruf zählt nur eine Erklärung, die
	// danach unterschrieben wurde. Die Meldung steht sofort am Datumsfeld.
	const vorWiderruf = $derived.by(() => {
		const a = nachweis?.art ?? art;
		if (!a || !datum) return undefined;
		const am = papierVorWiderruf(kind, a, datum, stichtag);
		return am
			? `Die Erklärung ist vom ${datumText(datum)}, der Widerruf vom ${datumText(am)}. Es zählt nur eine Erklärung, die nach dem Widerruf unterschrieben wurde.`
			: undefined;
	});
	const dateiFehler = $derived(
		versucht ? papierDateiFehler(datei ?? { name: '', typ: '', groesse: 0 }) : undefined
	);

	function dateiGewaehlt(e: Event) {
		const f = (e.currentTarget as HTMLInputElement).files?.[0];
		if (!f) {
			datei = undefined;
			return;
		}
		const endung = f.name.split('.').pop()?.toLowerCase() ?? '';
		datei = { name: f.name, typ: f.type || typNachEndung[endung] || '', groesse: f.size };
	}

	function pruefen(): boolean {
		versucht = true;
		if (artFehler) {
			document.querySelector<HTMLInputElement>(`#art-${uid} input`)?.focus();
			return false;
		}
		if (fotoFehler) {
			document.getElementById(`${uid}-punkte`)?.querySelector<HTMLInputElement>('input')?.focus();
			return false;
		}
		if (datumFehler || vorWiderruf) {
			document.getElementById(`datum-${uid}`)?.focus();
			return false;
		}
		if (dateiFehler) {
			dateiFeld?.focus();
			return false;
		}
		return true;
	}

	function speichern() {
		if (!art || !datei) return;
		// Wert vorher holen: Nach der Aktion nicht mehr aus abgeleiteten Werten lesen.
		const punkte = istFotos ? [...fotoPunkte] : undefined;
		if (nachweis) {
			melden(
				papierErsetzen(kind.id, nachweis.id, datum, datei, stichtag, punkte)
					? 'Erklärung ersetzt.'
					: 'Das war nicht möglich.'
			);
			return;
		}
		melden(
			papierHochladen(kind.id, art, datum, datei, stichtag, punkte)
				? 'Erklärung hochgeladen. Die Zustimmung gilt ab sofort.'
				: 'Das war nicht möglich.'
		);
	}

	const artText = (id: PapierArt) => papierArten.find((a) => a.id === id)?.text ?? id;
</script>

<Bestaetigung
	bind:offen
	titel={nachweis ? 'Erklärung ersetzen' : 'Erklärung hochladen'}
	bestaetigenText={nachweis ? 'Ersetzen' : 'Hochladen'}
	{pruefen}
	onbestaetigen={speichern}
>
	<div class="formular">
		<p class="absatz">
			{#if nachweis}
				{artText(nachweis.art)}, unterschrieben am {datumText(nachweis.datum)}. Die neue Datei
				ersetzt die alte.
			{:else}
				Die unterschriebene Erklärung der Erziehungsberechtigten von {kind.vorname}. Die Zustimmung
				gilt ab dem Hochladen.
			{/if}
		</p>

		{#if !nachweis}
			<fieldset
				id="art-{uid}"
				class="arten"
				aria-describedby={artFehler ? `art-${uid}-fehler` : undefined}
			>
				<legend>Wofür gilt die Erklärung?</legend>
				{#each papierArten as a (a.id)}
					<label class="art" class:gewaehlt={art === a.id}>
						<input type="radio" name="art-{uid}" value={a.id} bind:group={art} />
						<span>{a.text}</span>
					</label>
				{/each}
				{#if artFehler}<span class="fehler" id="art-{uid}-fehler">{artFehler}</span>{/if}
			</fieldset>
		{/if}

		{#if istFotos}
			<fieldset
				id="{uid}-punkte"
				class="punkte"
				aria-describedby={fotoFehler ? `${uid}-punkte-fehler` : undefined}
			>
				<legend>Was ist auf dem Papier angekreuzt?</legend>
				<FotoPunkteWahl bind:punkte={fotoPunkte} />
				{#if fotoFehler}<span class="fehler" id="{uid}-punkte-fehler">{fotoFehler}</span>{/if}
			</fieldset>
		{/if}

		<Feld
			id="datum-{uid}"
			label="Datum der Unterschrift"
			pflicht
			fehler={datumFehler ?? vorWiderruf}
		>
			{#snippet children(a)}
				<input {...a} type="date" max={stichtag} bind:value={datum} />
			{/snippet}
		</Feld>

		<Feld
			id="datei-{uid}"
			label="Datei"
			hilfe="PDF oder Foto (JPG, PNG, HEIC), höchstens 10 MB"
			pflicht
			fehler={dateiFehler}
		>
			{#snippet children(a)}
				<input
					{...a}
					bind:this={dateiFeld}
					type="file"
					accept=".pdf,.jpg,.jpeg,.png,.heic"
					onchange={dateiGewaehlt}
				/>
			{/snippet}
		</Feld>

		<p class="leise">Testversion: Die Datei selbst wird nicht gespeichert.</p>
	</div>
</Bestaetigung>

<style>
	.formular {
		display: grid;
		gap: var(--abstand-3);
		color: var(--text);
	}
	.absatz {
		margin: 0;
		color: var(--text-leise);
	}
	.punkte {
		margin: 0;
		padding: 0;
		border: none;
		min-width: 0;
	}
	.punkte legend {
		margin-bottom: 0;
	}
	.arten {
		margin: 0;
		padding: 0;
		border: none;
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
	}
	legend {
		padding: 0;
		margin-bottom: var(--abstand-2);
		font-weight: 700;
		font-size: 14px;
	}
	.art {
		position: relative;
		display: flex;
		align-items: center;
		min-height: 48px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		font-weight: 700;
		cursor: pointer;
	}
	.art.gewaehlt {
		border-color: var(--akzent);
		box-shadow: inset 0 0 0 1px var(--akzent);
	}
	.art input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.art:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	input[type='file'] {
		min-height: 44px;
		max-width: 100%;
	}
	.fehler {
		font-size: 14px;
		font-weight: 700;
		color: var(--warnung);
	}
	.leise {
		margin: 0;
		font-size: 14px;
		color: var(--text-leise);
	}
</style>
