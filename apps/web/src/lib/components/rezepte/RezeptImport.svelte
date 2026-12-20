<script lang="ts">
	import Ablagefeld from '#lib/components/Ablagefeld.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import KachelWahl from '#lib/components/KachelWahl.svelte';
	import {
		DATEI_MAX_BYTES,
		rezeptAusText,
		rezepteAusDatei,
		rezepteAusHtml,
		type Erkannt
	} from '#lib/rezepte/erkennen.ts';

	/*
	 * Rezepte holen (Block E2b): Text einfügen, PDF mit Text oder eine Datei
	 * der Sammlung. Alles bleibt im Browser. Der Text eines PDFs landet zuerst
	 * im Textfeld, dort lässt er sich noch ausbessern. Danach kommt immer die
	 * Vorschau zum Prüfen; gespeichert wird erst dort.
	 */
	let {
		offen = $bindable(false),
		start = 'text',
		onerkannt
	}: {
		offen?: boolean;
		/** E2c: mit welchem Weg der Dialog aufgeht (aus „Neues Rezept“). */
		start?: 'text' | 'pdf' | 'datei';
		onerkannt: (liste: Erkannt[]) => void;
	} = $props();
	const uid = $props.id();

	type Weg = 'text' | 'pdf' | 'datei';
	let weg = $state<Weg>('text');
	let text = $state('');
	let pdf = $state<File | null>(null);
	let datei = $state<File | null>(null);
	let dateiInhalt = $state('');
	let liest = $state(false);
	let fehler = $state('');
	let ergebnis: Erkannt[] = [];
	const TEXT_MAX = 50_000;
	const BEISPIEL = ['Kaiserschmarrn', 'für 8 Personen', '400 g Mehl', '1 l Milch', '…'].join(
		String.fromCharCode(10)
	);

	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			text = '';
			pdf = null;
			datei = null;
			dateiInhalt = '';
			fehler = '';
			weg = start;
		}
		warOffen = offen;
	});

	// PDF gleich beim Wählen lesen: der Text kommt ins Textfeld.
	let pdfLauf = 0;
	$effect(() => {
		const f = pdf;
		if (!f) return;
		const lauf = ++pdfLauf;
		fehler = '';
		liest = true;
		(async () => {
			try {
				const { pdfText, PDF_MAX_BYTES } = await import('#lib/rezepte/pdfLesen.ts');
				if (f.size > PDF_MAX_BYTES) throw new Error('Das PDF ist größer als 10 MB.');
				const t = await pdfText(await f.arrayBuffer());
				if (lauf !== pdfLauf) return;
				text = t.slice(0, TEXT_MAX);
			} catch (e) {
				if (lauf !== pdfLauf) return;
				fehler = e instanceof Error && e.message ? e.message : 'Das PDF ließ sich nicht lesen.';
				pdf = null;
			} finally {
				if (lauf === pdfLauf) liest = false;
			}
		})();
	});

	$effect(() => {
		const f = datei;
		dateiInhalt = '';
		if (!f) return;
		fehler = '';
		if (f.size > DATEI_MAX_BYTES) {
			fehler = 'Die Datei ist größer als 2 MB.';
			datei = null;
			return;
		}
		f.text().then(
			(t) => {
				if (datei === f) dateiInhalt = t;
			},
			() => (fehler = 'Die Datei ließ sich nicht lesen.')
		);
	});

	// Live-Vorschau beim Tippen/Einfügen (nur Text und PDF), kurz verzögert.
	let vorschau = $state<{ name: string; zutaten: number; schritte: number; anzahl: number } | null>(
		null
	);
	$effect(() => {
		const t = text.trim();
		const w = weg;
		if (w === 'datei' || !t) {
			vorschau = null;
			return;
		}
		const zeit = setTimeout(() => {
			const r = ausText(t);
			vorschau = r.length
				? {
						name: r[0].name,
						zutaten: r[0].zutaten.length,
						schritte: r[0].zubereitung.length,
						anzahl: r.length
					}
				: null;
		}, 250);
		return () => clearTimeout(zeit);
	});

	function ausText(t: string): Erkannt[] {
		// Quelltext einer Webseite oder JSON eingefügt: schema.org-Daten nutzen.
		if (/application\/ld\+json/i.test(t) || /^[[{]/.test(t)) {
			const html = /^[[{]/.test(t) ? rezepteAusDatei(t).rezepte : rezepteAusHtml(t);
			if (html.length) return html;
		}
		const r = rezeptAusText(t, pdf ? `PDF: ${pdf.name}` : undefined);
		return r ? [r] : [];
	}

	function erkennen(): Erkannt[] {
		if (weg === 'datei') {
			const r = rezepteAusDatei(dateiInhalt);
			if (r.fehler && r.rezepte.length === 0) fehler = r.fehler;
			return r.rezepte;
		}
		return ausText(text.trim());
	}

	function pruefen() {
		fehler = '';
		if (liest) {
			fehler = 'Das PDF wird noch gelesen.';
			return false;
		}
		if (weg === 'datei' && !dateiInhalt) {
			fehler = fehler || 'Bitte eine Datei wählen.';
			return false;
		}
		if (weg !== 'datei' && !text.trim()) {
			fehler = weg === 'pdf' ? 'Bitte ein PDF wählen.' : 'Bitte den Rezepttext einfügen.';
			return false;
		}
		ergebnis = erkennen();
		if (ergebnis.length === 0) fehler = fehler || 'Darin ist kein Rezept zu finden.';
		return ergebnis.length > 0;
	}

	const wege = [
		{
			wert: 'text',
			text: 'Text einfügen',
			icon: 'clipboard-list',
			hinweis: 'Aus Mail, Webseite, Notiz'
		},
		{ wert: 'pdf', text: 'PDF', icon: 'file-text', hinweis: 'Mit Text, kein Scan' },
		{ wert: 'datei', text: 'Datei', icon: 'upload', hinweis: 'Aus „Exportieren“' }
	] as const;
</script>

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="download"
	titel="Rezepte importieren"
	erklaerung="Alles bleibt auf diesem Gerät. Vor dem Speichern kannst du jedes Rezept prüfen."
	bestaetigenText="Erkennen"
	{pruefen}
	onbestaetigen={() => onerkannt(ergebnis)}
>
	<div class="import">
		<KachelWahl bezeichnung="Woher kommt das Rezept?" optionen={wege} bind:wert={weg} />

		{#if weg === 'pdf'}
			<Ablagefeld
				bezeichnung="PDF wählen"
				hinweis="Bis 10 MB, höchstens 20 Seiten. Der Text erscheint darunter zum Ausbessern."
				accept="application/pdf,.pdf"
				bind:datei={pdf}
				onentfernen={() => {
					pdf = null;
					text = '';
				}}
			/>
			{#if liest}<p class="status" role="status">PDF wird gelesen …</p>{/if}
		{/if}

		{#if weg === 'datei'}
			<Ablagefeld
				bezeichnung="Datei wählen"
				hinweis="Eine Rezeptdatei aus „Exportieren“ (.json) oder eine gespeicherte Webseite (.html)."
				accept="application/json,.json,text/html,.html,.htm"
				bind:datei
				onentfernen={() => (datei = null)}
			/>
		{:else if weg === 'text' || text || pdf}
			<Feld
				id="{uid}-text"
				label={weg === 'pdf' ? 'Text aus dem PDF' : 'Rezepttext'}
				pflicht
				hilfe="Titel, Zutaten mit Mengen und die Zubereitung. Der Quelltext einer Rezeptseite geht auch."
			>
				{#snippet children(a)}
					<textarea {...a} rows="10" maxlength={TEXT_MAX} placeholder={BEISPIEL} bind:value={text}
					></textarea>
				{/snippet}
			</Feld>
		{/if}

		{#if weg !== 'datei' && text.trim()}
			<p class={['erkannt', { leer: !vorschau }]} aria-live="polite">
				<Icon name={vorschau ? 'circle-check' : 'circle-alert'} groesse={16} />
				{#if vorschau}
					<span>
						<b>{vorschau.name}</b>
						{#if vorschau.anzahl > 1}und {vorschau.anzahl - 1} weitere{/if}
						<span class="leise-zahl"
							>{vorschau.zutaten}
							{vorschau.zutaten === 1 ? 'Zutat' : 'Zutaten'} · {vorschau.schritte}
							{vorschau.schritte === 1 ? 'Schritt' : 'Schritte'}</span
						>
					</span>
				{:else}
					<span>Noch kein Rezept zu erkennen. Erste Zeile ist der Titel, dann die Zutaten.</span>
				{/if}
			</p>
		{/if}

		{#if fehler}<p class="fehler" role="alert">
				<Icon name="circle-alert" groesse={16} />
				{fehler}
			</p>{/if}

		<div class="spaeter">
			<p class="leise"><b>Kommt mit dem Server:</b></p>
			<ul>
				<li><Icon name="link" groesse={16} /> Rezept von einer Webseite über den Link holen</li>
				<li>
					<Icon name="camera" groesse={16} /> Foto oder gescanntes Rezept lesen (Texterkennung)
				</li>
			</ul>
		</div>
	</div>
</Bestaetigung>

<style>
	.import {
		display: grid;
		gap: var(--abstand-3);
	}
	.status {
		margin: 0;
		color: var(--text-leise);
	}
	.erkannt {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		margin: 0;
		padding: 10px 12px;
		border-radius: var(--radius-mittel);
		background: color-mix(in srgb, var(--erfolg) 10%, var(--flaeche));
		color: var(--text);
		font-size: 14px;
	}
	.erkannt :global(svg) {
		flex: none;
		margin-top: 2px;
		color: var(--erfolg);
	}
	.erkannt.leer {
		background: color-mix(in srgb, var(--text) 5%, var(--flaeche));
		color: var(--text-leise);
	}
	.erkannt.leer :global(svg) {
		color: var(--text-leise);
	}
	.leise-zahl {
		display: block;
		color: var(--text-leise);
		font-size: 13px;
	}
	.fehler {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0;
		color: var(--warnung-dunkel);
		font-weight: 700;
	}
	.spaeter {
		padding: var(--abstand-2) var(--abstand-3);
		border: 1px dashed var(--farbe-linie);
		border-radius: var(--radius-mittel);
		color: var(--text-leise);
		font-size: 14px;
	}
	.spaeter p {
		margin: 0 0 4px;
	}
	.spaeter ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 4px;
	}
	.spaeter li {
		display: flex;
		align-items: center;
		gap: 8px;
	}
</style>
