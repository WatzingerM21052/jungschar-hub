<script lang="ts" module>
	/**
	 * Vergleich eines Punkts bei 14–17 (Design-Runde D2b): was die
	 * Jugendlichen (`kind`) und die Eltern gewählt haben und was damit gilt.
	 * `text` ist der volle Satz für Screenreader, z. B. „Eltern: ja, du: nein,
	 * gilt: nein“; sichtbar sind nur die Zeichen und die Farbe der Zeile.
	 */
	export type FotoVergleich = { kind: boolean; eltern: boolean; gilt: boolean; text: string };
</script>

<script lang="ts">
	import FotoSeitenZeichen from '#lib/components/meinkind/FotoSeitenZeichen.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import {
		FOTO_HINWEIS_GALERIE,
		FOTO_PUNKTE,
		fotoVoraussetzung,
		type FotoPunkt
	} from '#lib/verwaltung/fotos.ts';

	/*
	 * Die sieben Foto-Punkte zum Wählen (Design-Runde D2, Spez. §3): oben der
	 * Hauptschalter F1, darunter „Wo dürfen Fotos gezeigt werden?“ mit F2, F7
	 * (eingerückt unter F2), F3, F4, F5, dann F6. Ein Unterpunkt ist gesperrt
	 * und steht aus, solange seine Voraussetzung fehlt; die Wahl bleibt aber
	 * gemerkt und kommt zurück, sobald die Voraussetzung wieder da ist.
	 * Gespeichert wird erst beim Aufrufer, bereinigt (`fotosBereinigt`).
	 * Genutzt im Foto-Dialog und im Papier-Formular.
	 */
	let {
		punkte = $bindable([]),
		vergleich
	}: {
		punkte?: FotoPunkt[];
		/** Bei 14–17: beide Seiten als Zeichen unter dem Punkt, die Zeile grün (gilt) oder rot. */
		vergleich?: (punkt: FotoPunkt) => FotoVergleich | undefined;
	} = $props();

	const uid = $props.id();
	const menge = $derived(new Set(punkte));
	const text = (p: FotoPunkt) => FOTO_PUNKTE.find((x) => x.punkt === p)!.text;
	const frei = (p: FotoPunkt) => fotoVoraussetzung(p, menge);

	// Warum ein Unterpunkt gesperrt ist (Review I-1): zuerst der eigentliche
	// Grund, also F1, wenn er fehlt.
	function gesperrtWeil(p: FotoPunkt): string | undefined {
		if (frei(p)) return undefined;
		if (!menge.has('F1')) return 'Erst „Darf fotografiert werden“ einschalten.';
		if (p === 'F7') return 'Erst „Galerie für Familien, die dabei waren“ einschalten.';
		return 'Erst einen Ort der Veröffentlichung wählen (Pfarrblatt, Website oder Social Media).';
	}

	const janein = (wert: boolean) => (wert ? 'ja' : 'nein');

	// Tönung der Zeile (Entscheidung 1.11.): grün, wenn der Punkt gilt; rot,
	// wenn eine Seite ja sagt und er trotzdem nicht gilt (uneinig, oder F6 bei
	// verschiedenen Orten, Review I-1); beide nein bleibt neutral.
	function ton(v: FotoVergleich | undefined): 'gilt' | 'gilt-nicht' | undefined {
		if (!v) return undefined;
		if (v.gilt) return 'gilt';
		return v.kind || v.eltern ? 'gilt-nicht' : undefined;
	}

	function setzen(p: FotoPunkt, an: boolean) {
		punkte = an ? [...punkte.filter((x) => x !== p), p] : punkte.filter((x) => x !== p);
	}
</script>

{#snippet punkt(p: FotoPunkt, beschreibung?: string)}
	{@const v = vergleich?.(p)}
	{@const grund = gesperrtWeil(p)}
	<div class="punkt" data-gilt={v ? janein(v.gilt) : undefined} data-ton={ton(v)}>
		<Schalter
			id="{uid}-{p}"
			label={text(p)}
			{beschreibung}
			gesperrt={!!grund}
			beschriebenVon={[grund ? `${uid}-${p}-grund` : '', v ? `${uid}-${p}-gilt` : '']
				.filter(Boolean)
				.join(' ')}
			bind:an={() => menge.has(p) && frei(p), (an: boolean) => setzen(p, an)}
		/>
		{#if grund}<p class="grund" id="{uid}-{p}-grund">{grund}</p>{/if}
		{#if v}
			<p
				class="vergleich"
				id="{uid}-{p}-gilt"
				data-punkt={p}
				data-kind={janein(v.kind)}
				data-eltern={janein(v.eltern)}
			>
				<FotoSeitenZeichen wer="kind" stand={janein(v.kind)} />
				<FotoSeitenZeichen wer="eltern" stand={janein(v.eltern)} />
				<span class="unsichtbar">{v.text}</span>
			</p>
		{/if}
	</div>
{/snippet}

<div class="wahl">
	{@render punkt('F1')}
	<h3 class="ueberschrift">Wo dürfen Fotos gezeigt werden?</h3>
	{@render punkt('F2', FOTO_HINWEIS_GALERIE)}
	<div class="eingerueckt">{@render punkt('F7')}</div>
	{@render punkt('F3')}
	{@render punkt('F4')}
	{@render punkt('F5')}
	<div class="vorname">{@render punkt('F6')}</div>
</div>

<style>
	.wahl {
		display: grid;
		min-width: 0;
		color: var(--text);
	}
	.ueberschrift {
		margin: 0;
		padding: var(--abstand-3) 0 2px;
		border-top: 1px solid var(--farbe-linie);
		font-size: var(--text-h3);
	}
	.eingerueckt {
		padding-left: var(--abstand-5);
	}
	.vorname {
		margin-top: var(--abstand-1);
	}
	.grund {
		margin: -8px 0 10px;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	/* 14–17: die ganze Zeile dezent grün (gilt) oder rot (gilt trotz Ja nicht), sonst neutral. */
	/* Neutrale Zeilen gleich eingerückt, damit die Zeichen untereinander stehen. */
	.punkt[data-gilt] {
		margin: 3px 0;
		padding: 0 var(--abstand-3);
		border: 1px solid transparent;
		border-radius: var(--radius-mittel);
	}
	.punkt[data-ton='gilt'] {
		border-color: var(--erfolg-rand);
		background: var(--erfolg-flaeche);
	}
	.punkt[data-ton='gilt-nicht'] {
		border-color: var(--warnung-rand);
		background: var(--warnung-flaeche);
	}
	.punkt[data-ton] :global(.schalter-zeile) {
		border-top: 0;
	}
	.vergleich {
		display: flex;
		gap: var(--abstand-3);
		margin: -8px 0 10px;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
