<script module lang="ts">
	export type PassAbzeichen = {
		id: string;
		titel: string;
		/** Wann das Abzeichen vergeben wurde (ISO-Tag). */
		datum: string;
		/** Kurzer Erinnerungssatz, z. B. „Beim Sternsingen dabei“. */
		wofuer: string;
		/** Bild des Aufnähers, sonst nach id. */
		motiv?: string;
	};
</script>

<script lang="ts">
	import { asset } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import { demoJetzt } from '#lib/demo/zustand.svelte.ts';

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

	/*
	 * Bewegung (User 28.11.): Beim Öffnen werden die Aufnäher nacheinander
	 * entlang des Wegs „aufgenäht“. Abzeichen aus den letzten 30 Tagen tragen
	 * eine kleine Marke „Neu“ und glänzen einmal kurz auf. Ohne Bewegung
	 * bleibt nur die Marke.
	 */
	const NEU_TAGE = 30;
	const neuAb = (() => {
		const d = demoJetzt();
		d.setDate(d.getDate() - NEU_TAGE);
		return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	})();
	const istNeu = (a: PassAbzeichen) => a.datum >= neuAb;
</script>

<section class="pass" aria-labelledby={titelId}>
	<!-- Pass-Heft (Entwurfsrunde 30.11., Variante B): Umschlagkante, Heftnaht, Stempelseite. -->
	<p class="marke" aria-hidden="true">Jungschar · Abenteuer-Pass</p>
	<!-- Wasserzeichen: Kompassrose. -->
	<svg class="wappen" viewBox="-50 -50 100 100" aria-hidden="true">
		<circle r="44" fill="none" stroke="currentColor" stroke-width="2" />
		<circle r="36" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2 4" />
		<path d="M0 -40 L7 0 L0 40 L-7 0Z M-40 0 L0 -7 L40 0 L0 7Z" fill="currentColor" />
	</svg>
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
						<span class="bild" style:--neigung="{neigung[i % neigung.length]}deg" style:--i={i}>
							<img src={asset(abzeichenBild(a.motiv ?? a.id))} alt="" width="72" height="72" />
							{#if istNeu(a)}
								<span
									class="glanz"
									aria-hidden="true"
									style:mask-image="url({asset(abzeichenBild(a.motiv ?? a.id))})"
								></span>
							{/if}
						</span>
						{#if istNeu(a)}<span class="neu-marke" aria-hidden="true">Neu</span>{/if}
						<span
							>{a.titel}{#if istNeu(a)}<span class="vorlesen">, neu</span>{/if}</span
						>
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
	/*
	 * Pass-Heft: Papierseite mit grüner Umschlagkante links, Heftnaht und
	 * feinen Linien. Die Abzeichen liegen wie Stempel auf der Seite.
	 */
	.pass {
		position: relative;
		padding: var(--abstand-5) var(--abstand-5) var(--abstand-4) calc(var(--abstand-5) + 18px);
		border-radius: 6px 18px 18px 6px;
		background:
			repeating-linear-gradient(to bottom, transparent 0 31px, rgb(161 125 73 / 0.12) 31px 32px),
			#fbf5e6;
		box-shadow:
			0 1px 0 rgb(21 40 42 / 0.05),
			0 10px 28px rgb(11 74 80 / 0.14);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.pass::before {
		content: '';
		position: absolute;
		inset: 0 auto 0 0;
		width: 14px;
		border-radius: 6px 0 0 6px;
		background: linear-gradient(to right, #0b4a50, #1b6a68);
	}
	/* Heftnaht entlang der Bindung. */
	.pass::after {
		content: '';
		position: absolute;
		top: 14px;
		bottom: 14px;
		left: 22px;
		border-left: 2px dashed rgb(161 125 73 / 0.45);
	}
	.wappen {
		position: absolute;
		top: var(--abstand-4);
		right: var(--abstand-4);
		width: 88px;
		height: 88px;
		color: #a17d49;
		opacity: 0.16;
		rotate: -12deg;
		pointer-events: none;
	}
	.marke {
		margin: 0;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #8a6a3c;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h1, 2rem);
	}
	.karte {
		border-top: 2px solid rgb(161 125 73 / 0.25);
		border-bottom: 2px solid rgb(161 125 73 / 0.25);
		padding: var(--abstand-4) 0;
	}
	.weg {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
		gap: var(--abstand-4) var(--abstand-2);
		justify-items: center;
	}
	.station {
		position: relative;
		display: flex;
		justify-content: center;
	}
	.station:nth-child(3n + 2) {
		padding-top: 10px;
	}
	/* Stempel wirken leicht eingefärbt ins Papier gedrückt. */
	.station img {
		filter: saturate(0.92) contrast(1.02);
		mix-blend-mode: multiply;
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
		background: rgb(255 255 255 / 0.7);
		border-color: var(--akzent);
	}
	img {
		display: block;
		width: 72px;
		height: 72px;
	}
	/* Aufnäher samt Glanz; die Neigung sitzt hier, damit der Glanz mitkippt. */
	.bild {
		position: relative;
		display: block;
		width: 72px;
		height: 72px;
		rotate: var(--neigung, 0deg);
		animation: aufnaehen 0.55s cubic-bezier(0.3, 1.45, 0.5, 1) calc(0.1s + var(--i) * 0.09s)
			backwards;
	}
	@keyframes aufnaehen {
		from {
			opacity: 0;
			scale: 0.5;
			rotate: calc(var(--neigung, 0deg) - 30deg);
		}
	}
	/* Ein heller Streifen fährt einmal über den Aufnäher, nur auf dem Stoff. */
	.glanz {
		position: absolute;
		inset: 0;
		mask-size: 100% 100%;
		background: linear-gradient(
				105deg,
				transparent 43%,
				rgb(255 255 255 / 0.7) 50%,
				transparent 57%
			)
			no-repeat;
		background-size: 300% 100%;
		background-position: 100% 0;
		opacity: 0;
		animation: glanz 1.1s ease-in-out calc(0.75s + var(--i) * 0.09s) both;
	}
	@keyframes glanz {
		0% {
			opacity: 1;
			background-position: 100% 0;
		}
		100% {
			opacity: 1;
			background-position: 0% 0;
		}
	}
	.neu-marke {
		position: absolute;
		top: 0;
		right: 0;
		padding: 1px 7px;
		border-radius: var(--radius-pille);
		background: var(--farbe-gelb);
		color: var(--farbe-tinte);
		font-size: 11px;
		font-weight: 700;
		line-height: 1.5;
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.15);
		animation: marke 0.35s cubic-bezier(0.3, 1.6, 0.5, 1) 0.9s backwards;
	}
	@keyframes marke {
		from {
			opacity: 0;
			scale: 0.4;
		}
	}
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	@media (prefers-reduced-motion: reduce) {
		.bild,
		.glanz,
		.neu-marke {
			animation: none;
		}
	}
	.frei {
		position: relative;
		color: var(--text-leise);
		font-weight: 500;
	}
	/* Der freie Platz verdeckt den Weg dahinter wie die Aufnäher. */
	.frei img {
		opacity: 0.55;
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
