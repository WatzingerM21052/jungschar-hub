<script lang="ts" module>
	export type ImportWeg = 'link' | 'foto' | 'text' | 'pdf' | 'datei';
</script>

<script lang="ts">
	import Ablagefeld from '#lib/components/Ablagefeld.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import KachelWahl from '#lib/components/KachelWahl.svelte';
	import { geraet } from '#lib/testraum/art.ts';
	import { linkAus, rezepteVonSeite } from '#lib/testraum/rezeptSeite.ts';
	import {
		DATEI_MAX_BYTES,
		rezeptAusText,
		rezepteAusDatei,
		rezepteAusHtml,
		type Erkannt
	} from '#lib/rezepte/erkennen.ts';

	/*
	 * Rezepte holen (Block E2b): Link, Foto, Text, PDF oder eine Datei der
	 * Sammlung. Außer beim Link bleibt alles im Browser (Entscheidung 0043).
	 * Der Text aus PDF oder Foto landet zuerst im Textfeld, dort lässt er sich noch ausbessern. Danach kommt immer die
	 * Vorschau zum Prüfen; gespeichert wird erst dort.
	 */
	let {
		offen = $bindable(false),
		start = 'text',
		onerkannt
	}: {
		offen?: boolean;
		/** E2c: mit welchem Weg der Dialog aufgeht (aus „Neues Rezept“). */
		start?: ImportWeg;
		onerkannt: (liste: Erkannt[]) => void;
	} = $props();
	const uid = $props.id();

	let weg = $state<ImportWeg>('text');
	let link = $state('');
	let foto = $state<File | null>(null);
	let prozent = $state(0);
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
			link = '';
			pdf = null;
			foto = null;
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

	// Foto: gleich lesen, der Text kommt zum Ausbessern ins Textfeld.
	let fotoLauf = 0;
	$effect(() => {
		const f = foto;
		const lauf = ++fotoLauf;
		if (!f) return;
		fehler = '';
		text = '';
		prozent = 0;
		liest = true;
		(async () => {
			try {
				const { fotoText } = await import('#lib/rezepte/texterkennung.ts');
				const t = await fotoText(f, (p) => lauf === fotoLauf && (prozent = p));
				if (lauf === fotoLauf) text = t.slice(0, TEXT_MAX);
			} catch (e) {
				if (lauf !== fotoLauf) return;
				fehler = e instanceof Error && e.message ? e.message : 'Das Foto ließ sich nicht lesen.';
				foto = null;
			} finally {
				if (lauf === fotoLauf) liest = false;
			}
		})();
	});
	function wegWechseln() {
		fehler = '';
		if (foto || pdf) text = '';
		pdfLauf++;
		pdf = null;
		foto = null;
		liest = false;
	}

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
		if (w === 'datei' || w === 'link' || !t) {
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

	async function vonSeite() {
		const r = await rezepteVonSeite(linkAus(link)!);
		if ('fehler' in r) return r.fehler;
		ergebnis = r.rezepte;
	}

	function pruefen() {
		fehler = '';
		if (weg === 'link') {
			if (!linkAus(link)) fehler = 'Bitte den Link zur Rezeptseite einfügen.';
			return !fehler;
		}
		if (liest) {
			fehler = weg === 'foto' ? 'Das Foto wird noch gelesen.' : 'Das PDF wird noch gelesen.';
			return false;
		}
		if (weg === 'datei' && !dateiInhalt) {
			fehler = fehler || 'Bitte eine Datei wählen.';
			return false;
		}
		if (weg !== 'datei' && !text.trim()) {
			fehler = {
				...{ pdf: 'Bitte ein PDF wählen.', foto: 'Bitte ein Foto wählen.' },
				text: 'Bitte den Rezepttext einfügen.'
			}[weg as 'pdf' | 'foto' | 'text'];
			return false;
		}
		ergebnis = erkennen();
		if (ergebnis.length === 0) fehler = fehler || 'Darin ist kein Rezept zu finden.';
		return ergebnis.length > 0;
	}

	// Den Link holt der Server, den hat nur das echte Konto.
	const wege = $derived([
		...(geraet.echt ? [{ wert: 'link', text: 'Link', icon: 'link' } as const] : []),
		{ wert: 'foto', text: 'Foto', icon: 'camera' } as const,
		{ wert: 'text', text: 'Text einfügen', icon: 'clipboard-list' } as const,
		{ wert: 'pdf', text: 'PDF', icon: 'file-text' } as const,
		{ wert: 'datei', text: 'Datei', icon: 'upload' } as const
	]);
</script>

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="download"
	titel="Rezepte importieren"
	bestaetigenText="Erkennen"
	{pruefen}
	absenden={weg === 'link' ? vonSeite : undefined}
	onbestaetigen={() => onerkannt(ergebnis)}
>
	<div class="import">
		<KachelWahl
			bezeichnung="Woher kommt das Rezept?"
			optionen={wege}
			bind:wert={
				() => weg,
				(w) => {
					weg = w;
					wegWechseln();
				}
			}
		/>

		{#if weg === 'link'}
			<Feld id="{uid}-link" label="Link zum Rezept" pflicht>
				{#snippet children(a)}
					<input
						{...a}
						type="url"
						inputmode="url"
						autocomplete="off"
						maxlength="2000"
						placeholder="https://"
						bind:value={link}
					/>
				{/snippet}
			</Feld>
		{/if}

		{#if weg === 'foto'}
			<Ablagefeld
				bezeichnung="Foto wählen"
				hinweis="Gedruckter Text, gerade von oben. Handschrift klappt meist nicht."
				accept="image/*"
				bind:datei={foto}
				onentfernen={() => {
					foto = null;
					text = '';
					liest = false;
				}}
			/>
			{#if liest}
				<p class="status" role="status">Foto wird gelesen …</p>
				<progress max="100" value={prozent} aria-label="Fortschritt"></progress>
			{/if}
		{/if}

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
		{:else if weg === 'text' || (weg !== 'link' && (text || pdf))}
			<Feld
				id="{uid}-text"
				label={{ pdf: 'Text aus dem PDF', foto: 'Text vom Foto' }[weg as string] ?? 'Rezepttext'}
				pflicht
				hilfe={weg === 'foto'
					? 'Vergleiche die Mengen kurz mit dem Foto.'
					: 'Titel, Zutaten mit Mengen und die Zubereitung.'}
			>
				{#snippet children(a)}
					<textarea {...a} rows="10" maxlength={TEXT_MAX} placeholder={BEISPIEL} bind:value={text}
					></textarea>
				{/snippet}
			</Feld>
		{/if}

		{#if weg !== 'datei' && weg !== 'link' && text.trim()}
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
	</div>
</Bestaetigung>

<style>
	.import {
		display: grid;
		gap: var(--abstand-3);
	}
	progress {
		width: 100%;
		accent-color: var(--primaer);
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
</style>
