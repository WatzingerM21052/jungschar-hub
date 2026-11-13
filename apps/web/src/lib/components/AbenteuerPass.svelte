<script module lang="ts">
	export type PassAbzeichen = {
		id: string;
		titel: string;
		/** Wann das Abzeichen vergeben wurde (ISO-Tag). */
		datum: string;
		/** Kurzer Erinnerungssatz, z. B. „Beim Sternsingen dabei“. */
		wofuer: string;
	};
</script>

<script lang="ts">
	import { asset } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';

	/*
	 * Abenteuer-Pass eines Kindes (Rework P11, Brief §11.4): Die Abzeichen liegen
	 * als Stationen an einem Weg über eine kleine Karte, in der Reihenfolge, in
	 * der sie dazukamen. Antippen zeigt Name, Datum und den kurzen
	 * Erinnerungssatz. Bewusst ohne Zähler: Geschwister stehen nebeneinander,
	 * und es soll kein Vergleich und keine Rangliste entstehen.
	 */
	let { kind, abzeichen }: { kind: string; abzeichen: PassAbzeichen[] } = $props();

	// Eigene ID je Pass: Auf der Seite stehen mehrere Pässe nebeneinander.
	const uid = $props.id();
	const titelId = `pass-${uid}`;
	const detailId = `pass-detail-${uid}`;
	// Deutscher Genitiv: „Lenas“, aber „Jonas’“ (Name endet auf s, ß, x, z).
	const wessen = $derived(/[sßxz]$/i.test(kind) ? `${kind}’` : `${kind}s`);

	// Ältestes zuerst: Der Weg beginnt beim ersten Erlebnis.
	const stationen = $derived([...abzeichen].sort((a, b) => a.datum.localeCompare(b.datum)));
	let gewaehltId = $state<string | null>(null);
	const gewaehlt = $derived(stationen.find((a) => a.id === gewaehltId));

	const datumLang = new Intl.DateTimeFormat('de-AT', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	});
	const tag = (iso: string) => datumLang.format(new Date(iso + 'T12:00'));
	// Leicht unterschiedliche Neigung, damit es wie aufgenäht wirkt.
	const neigung = [-8, 6, -3, 4];
</script>

<section class="pass" aria-labelledby={titelId}>
	<h2 id={titelId}>{wessen} Abenteuer-Pass</h2>
	<div class="karte">
		<ol class="weg">
			{#each stationen as a, i (a.id)}
				<li class="station">
					<button
						type="button"
						class="aufnaeher"
						class:gewaehlt={gewaehltId === a.id}
						aria-expanded={gewaehltId === a.id}
						aria-controls={detailId}
						onclick={() => (gewaehltId = gewaehltId === a.id ? null : a.id)}
					>
						<!-- Aufnäher aus der Bildwelt; der Name steht darunter. -->
						<img
							src={asset(abzeichenBild(a.id))}
							alt=""
							width="72"
							height="72"
							style="--neigung: {neigung[i % neigung.length]}deg"
						/>
						<span>{a.titel}</span>
					</button>
				</li>
			{/each}
			<li class="station frei">
				<img src={asset(abzeichenBild('frei'))} alt="" width="72" height="72" />
				<span>noch frei</span>
			</li>
		</ol>
	</div>
	<div class="detail" id={detailId} aria-live="polite">
		{#if gewaehlt}
			<p>
				<strong>{gewaehlt.titel.replaceAll('­', '')}</strong>
				<span class="wann">{tag(gewaehlt.datum)}</span>
			</p>
			<p class="satz">{gewaehlt.wofuer}</p>
		{:else if stationen.length}
			<p class="tipp">Tippe auf ein Abzeichen und sieh, woran es erinnert.</p>
		{:else}
			<p class="tipp">Das erste Abzeichen wartet schon auf das nächste Erlebnis.</p>
		{/if}
	</div>
</section>

<style>
	.pass {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	/* Die kleine Karte: Wiese mit sanften Hügeln, darauf der Weg. */
	.karte {
		border-radius: var(--radius-mittel);
		background:
			radial-gradient(120% 90% at 0% 100%, rgb(59 122 63 / 0.16), transparent 60%),
			radial-gradient(110% 80% at 100% 0%, rgb(59 122 63 / 0.1), transparent 55%),
			var(--farbe-petrol-50);
		padding: var(--abstand-4) var(--abstand-3) var(--abstand-3);
	}
	.weg {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-4) 0;
	}
	/*
	 * Der Weg läuft als gestrichelte Linie hinter den Aufnähern durch jede
	 * Station. Er beginnt in der Mitte der ersten und endet in der Mitte der
	 * letzten; bricht die Reihe um, läuft er bis zum Rand und in der nächsten
	 * Reihe weiter.
	 */
	.station {
		position: relative;
		flex: 0 0 96px;
		display: flex;
		justify-content: center;
	}
	.station:nth-child(even) {
		padding-top: 14px;
	}
	.station::before {
		content: '';
		position: absolute;
		top: 43px;
		left: 0;
		right: 0;
		border-top: 3px dashed var(--farbe-ocker);
		opacity: 0.7;
	}
	.station:first-child::before {
		left: 50%;
	}
	.station:last-child::before {
		right: 50%;
	}
	.station:only-child::before {
		display: none;
	}
	.aufnaeher,
	.frei {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--abstand-1);
		text-align: center;
		font-size: var(--text-etikett);
		font-weight: 700;
		line-height: 1.15;
		hyphens: manual;
		overflow-wrap: anywhere;
		color: var(--text);
	}
	.aufnaeher {
		position: relative;
		width: 88px;
		min-height: 44px;
		padding: var(--abstand-1) 2px;
		border: 2px solid transparent;
		border-radius: var(--radius-mittel);
		background: transparent;
		font: inherit;
		font-size: var(--text-etikett);
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.aufnaeher:hover {
		background: rgb(255 255 255 / 0.6);
	}
	.aufnaeher.gewaehlt {
		background: var(--flaeche);
		border-color: var(--akzent);
	}
	img {
		display: block;
		width: 72px;
		height: 72px;
		rotate: var(--neigung, 0deg);
	}
	.frei {
		position: relative;
		color: var(--text-leise);
		font-weight: 500;
	}
	/* Der freie Platz verdeckt den Weg dahinter wie die Aufnäher. */
	.frei img {
		border-radius: 50%;
		background: var(--farbe-petrol-50);
	}
	.detail {
		min-height: 48px;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 2px;
	}
	.detail p {
		margin: 0;
	}
	.wann {
		margin-left: var(--abstand-2);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.satz {
		color: var(--text-leise);
	}
	.tipp {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
</style>
