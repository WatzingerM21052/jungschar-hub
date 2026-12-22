<script module lang="ts">
	import type { LiturgischeFarbe } from '#lib/minis/kirchenjahr.ts';

	export type DatumsmarkeTon = 'neutral' | LiturgischeFarbe;

	// Lokale Tage als Zeichenkette, Mittag gegen Zeitzonen-Verschiebung (wie kirchenjahr.ts).
	const alsDatum = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00`);
	/*
	 * Kurzformen fest, wie `formatTag` sie im Satz zeigt („So., 22. Nov.“):
	 * Allein formatiert lässt Chromium den Punkt weg („So“, „Dez“).
	 */
	const wochentage = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
	const monate = [
		'Jän.',
		'Feb.',
		'März',
		'Apr.',
		'Mai',
		'Juni',
		'Juli',
		'Aug.',
		'Sept.',
		'Okt.',
		'Nov.',
		'Dez.'
	];
	const wochentagKurz = { format: (d: Date) => wochentage[d.getDay()] };
	const monatKurz = { format: (d: Date) => monate[d.getMonth()] };
	const monatLang = new Intl.DateTimeFormat('de-AT', { month: 'long' });
	const tagLang = new Intl.DateTimeFormat('de-AT', {
		weekday: 'long',
		day: 'numeric',
		month: 'long'
	});
	const tagZahl = (iso: string) => Number(iso.slice(8, 10));
	const monatZahl = (iso: string) => Number(iso.slice(5, 7));

	type Inhalt = {
		oben: string;
		unten: string;
		art: 'tag' | 'zeitraum' | 'wechsel';
		vorlesen: string;
	};

	/** Was die Marke zeigt und vorliest: ein Tag, ein Zeitraum im Monat oder über den Monatswechsel. */
	function inhaltVon(
		datum?: string,
		von?: string,
		bis?: string,
		monat = false
	): Inhalt | undefined {
		if (datum) {
			const d = alsDatum(datum);
			return {
				oben: monat ? monatKurz.format(d) : wochentagKurz.format(d),
				unten: String(tagZahl(datum)),
				art: 'tag',
				vorlesen: tagLang.format(d)
			};
		}
		if (!von || !bis) return undefined;
		const a = alsDatum(von);
		const b = alsDatum(bis);
		if (von.slice(0, 7) === bis.slice(0, 7)) {
			return {
				oben: monatKurz.format(a),
				unten: `${tagZahl(von)}–${tagZahl(bis)}`,
				art: 'zeitraum',
				vorlesen: `${tagZahl(von)}. bis ${tagZahl(bis)}. ${monatLang.format(b)}`
			};
		}
		return {
			oben: `${tagZahl(von)}.${monatZahl(von)}.–`,
			unten: `${tagZahl(bis)}.${monatZahl(bis)}.`,
			art: 'wechsel',
			vorlesen: `${tagZahl(von)}. ${monatLang.format(a)} bis ${tagZahl(bis)}. ${monatLang.format(b)}`
		};
	}
</script>

<script lang="ts">
	/*
	 * Datumsmarke (D1, Spez. §2.2): kleines Feld 48 × 52 px für einen Tag
	 * („So.“ / „22“) oder einen Zeitraum („Dez.“ / „13–19“, über den
	 * Monatswechsel „30.11.–“ / „6.12.“). Der sichtbare Inhalt ist für
	 * Screenreader verborgen, vorgelesen wird der ausgeschriebene Satz.
	 *
	 * Der Ton kommt beim Aufrufer aus `lib/minis/kirchenjahr.ts`
	 * (`zeitFarbe[zeitAm(tag)]`). Die Marke zeigt die Zeit nie nur über die
	 * Farbe: Ihr Name steht beim Aufrufer als Text daneben.
	 */
	let {
		datum,
		von,
		bis,
		monat = false,
		ton = 'neutral'
	}: {
		/** Ein Tag (ISO `JJJJ-MM-TT`). */
		datum?: string;
		/** Erster Tag eines Zeitraums (statt `datum`). */
		von?: string;
		/** Letzter Tag eines Zeitraums. */
		bis?: string;
		/** Bei `datum`: Monat statt Wochentag oben (Verlauf, Druck über Monate). */
		monat?: boolean;
		ton?: DatumsmarkeTon;
	} = $props();

	const inhalt = $derived(inhaltVon(datum, von, bis, monat));
</script>

{#if inhalt}
	<span class="datumsmarke {inhalt.art}" data-ton={ton}>
		<span class="sichtbar" aria-hidden="true">
			<span class="oben">{inhalt.oben}</span>
			<span class="unten">{inhalt.unten}</span>
		</span>
		<span class="unsichtbar">{inhalt.vorlesen}</span>
	</span>
{/if}

<style>
	.datumsmarke {
		--marke-flaeche: var(--zweit-flaeche);
		--marke-text: var(--zweit-text);
		flex: 0 0 48px;
		width: 48px;
		height: 52px;
		box-sizing: border-box;
		/* 12 px nach Designbild §2: zwischen --radius-klein (8) und --radius-mittel (16). */
		border-radius: 12px;
		background: var(--marke-flaeche);
		color: var(--marke-text);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
	}
	.datumsmarke[data-ton='violett'] {
		--marke-flaeche: var(--liturgie-violett-hell);
		--marke-text: var(--liturgie-violett-hell-text);
	}
	.datumsmarke[data-ton='gruen'] {
		--marke-flaeche: var(--liturgie-gruen-hell);
		--marke-text: var(--liturgie-gruen-hell-text);
	}
	.datumsmarke[data-ton='rot'] {
		--marke-flaeche: var(--liturgie-rot-hell);
		--marke-text: var(--liturgie-rot-hell-text);
	}
	.datumsmarke[data-ton='weiss'] {
		--marke-flaeche: var(--liturgie-weiss-hell);
		--marke-text: var(--liturgie-weiss-text);
	}
	.sichtbar {
		display: flex;
		flex-direction: column;
		align-items: center;
		line-height: 1.1;
		white-space: nowrap;
	}
	.oben {
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.unten {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 20px;
	}
	.zeitraum .unten {
		font-family: var(--schrift-text);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	/* Über den Monatswechsel: zwei kleine Zeilen, damit „30.11.–“ in 48 px passt. */
	.wechsel .oben,
	.wechsel .unten {
		font-family: var(--schrift-text);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: -0.01em;
	}
	.wechsel .sichtbar {
		gap: 1px;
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
