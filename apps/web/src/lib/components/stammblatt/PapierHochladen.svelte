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
	import { papierErsetzen, papierHochladen } from '#lib/demo/papierAktionen.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Kind, PapierNachweis } from '#lib/verwaltung/modell.ts';
	import { papierDateiFehler, papierVorWiderruf } from '#lib/verwaltung/papier.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Unterschriebene Papier-Erklärung hochladen oder ersetzen (Paket 5b Task 5,
	 * Spez. §4.4). Testversion: Gemerkt werden nur Name, Typ und Größe der
	 * Datei, nie die Datei selbst. Mit `nachweis` ersetzt der Dialog diesen
	 * Nachweis, die Art steht dann fest.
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
			datum = n?.datum ?? '';
			datei = undefined;
			versucht = false;
			if (dateiFeld) dateiFeld.value = '';
		});
	});

	const artFehler = $derived(
		versucht && !art ? 'Bitte wähle, wofür die Erklärung gilt.' : undefined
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
		if (nachweis) {
			melden(
				papierErsetzen(kind.id, nachweis.id, datum, datei, stichtag)
					? 'Erklärung ersetzt.'
					: 'Das war nicht möglich.'
			);
			return;
		}
		melden(
			papierHochladen(kind.id, art, datum, datei, stichtag)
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
		gap: 14px;
		color: var(--text);
	}
	.absatz {
		margin: 0;
		color: var(--text-leise);
	}
	.arten {
		margin: 0;
		padding: 0;
		border: none;
		display: grid;
		gap: 8px;
		min-width: 0;
	}
	legend {
		padding: 0;
		margin-bottom: 8px;
		font-weight: 700;
		font-size: 14px;
	}
	.art {
		position: relative;
		display: flex;
		align-items: center;
		min-height: 48px;
		padding: 0 16px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: 14px;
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
		color: var(--farbe-warnung);
	}
	.leise {
		margin: 0;
		font-size: 14px;
		color: var(--text-leise);
	}
</style>
