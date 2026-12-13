<script lang="ts">
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { tick } from 'svelte';
	import { asset } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import Icon from '#lib/components/Icon.svelte';
	import PassBlattwende from '#lib/components/pass/PassBlattwende.svelte';
	import { passBewegung } from '#lib/pass/bewegung.svelte.ts';
	import PassFallendes from '#lib/components/pass/PassFallendes.svelte';
	import PassAbzeichenDialog from '#lib/components/pass/PassAbzeichenDialog.svelte';
	import PassWege from '#lib/components/pass/PassWege.svelte';
	import type { IconName } from '#lib/icons.ts';
	import { demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import type { SeitAngaben } from '#lib/meinkind/ausweis.ts';
	import {
		blattMit,
		filtern,
		istGefiltert,
		OHNE_FILTER,
		erstesBlatt,
		jahrText,
		neigung,
		neuAb,
		ohneTrenner,
		passBlaetter,
		passJahre,
		stempelDatum,
		tagLang,
		wessenVon,
		zeitVon,
		type PassAbzeichen,
		type PassFilter,
		type PassKind,
		jahresFenster
	} from '#lib/pass/blaetter.ts';
	import { monatJahr, type Jahreszeit } from '#lib/pass/wanderkarte.ts';

	/*
	 * Abenteuer-Pass als aufgeklapptes Heft (Pass-Rework 12.12., Entwurf A,
	 * Standard): links der Steckbrief, rechts ein Blatt mit sechs Aufnähern
	 * samt Datumsstempel. Je Jungscharjahr eigene Blätter, geöffnet beim
	 * neuesten. Das Heft liegt abends unter der Lampe auf dem Tisch (Abendlicht
	 * aus Entwurf B). Am Handy steht der Steckbrief über dem Blatt.
	 *
	 * Jede Größe passt: gezeichnet wird nur ein Blatt; Pfeile, Lesezeichen je
	 * Jahr und ab vier Blättern der Wegweiser (Jahr, Blatt, Suche) führen
	 * überall hin. Ohne Zähler und ohne Rangliste (Brief §11.4).
	 */
	let {
		kind,
		angaben,
		seit,
		abzeichen
	}: {
		kind: PassKind;
		angaben: SeitAngaben;
		/** Rückfall für „Dabei seit“, wenn nichts eingetragen ist. */
		seit: string;
		abzeichen: PassAbzeichen[];
	} = $props();

	const PRO_BLATT = 6;
	const uid = $props.id();
	const titelId = `heft-${uid}`;
	const wessen = $derived(wessenVon(kind.vorname));

	const heute = tagSchluessel(demoJetzt());
	const neuSeit = neuAb(demoJetzt());
	const istNeu = (a: PassAbzeichen) => a.datum >= neuSeit;

	// Filter (Jahr, Jahreszeit, Monat) wirken vor der Aufteilung; gefiltert ohne freien Platz.
	let filter = $state<PassFilter>(OHNE_FILTER);
	const sichtbar = $derived(filtern(abzeichen, filter));
	const gefiltert = $derived(istGefiltert(filter) && sichtbar.length > 0);
	const blaetter = $derived(
		gefiltert
			? passBlaetter(sichtbar, PRO_BLATT, heute, { frei: false })
			: passBlaetter(abzeichen, PRO_BLATT, heute)
	);
	const jahre = $derived(passJahre(blaetter));
	// Geöffnet beim neuesten Blatt; gewählt bleibt gewählt, solange es das Blatt gibt.
	let gewuenscht = $state<number | null>(null);
	const index = $derived(Math.min(gewuenscht ?? blaetter.length - 1, blaetter.length - 1));
	const blatt = $derived(blaetter[index]);
	// Nie mehr als fünf Bänder, auch nach Jahrzehnten (User 12.12.).
	const fensterJahre = $derived(jahresFenster(jahre, blatt?.jahr, 5));
	// Auf dem Steckbrief eine Zeile: bis fünf Jahre als Bänder, sonst drei plus „+N Jahre“.
	// Aktuelles Jahr zuerst, dann absteigend (User 12.12.).
	const absteigend = $derived([...jahre].reverse());
	const steckbriefJahre = $derived(jahre.length > 5 ? absteigend.slice(0, 3) : absteigend);
	// Alle übrigen Jahre (neueste zuerst) in der Klappliste „+N Jahre“.
	const restJahre = $derived(absteigend.filter((j) => !steckbriefJahre.includes(j)));
	const bandFarbe = (j: number) => LESEZEICHEN[jahre.indexOf(j) % LESEZEICHEN.length];
	let richtung = $state(1);
	/*
	 * Umblättern mit Eselsohr (PassBlattwende): Vor dem Wechsel wird die rechte
	 * Seite kopiert; rückwärts nach dem Wechsel auch die neue. Nur auf der
	 * Doppelseite und ohne reduzierte Bewegung.
	 */
	let rechtsSeite = $state<HTMLDivElement>();
	let wende = $state<{
		n: number;
		richtung: 1 | -1;
		alt: HTMLElement;
		neu: HTMLElement | null;
		lage: { links: number; oben: number; breite: number; hoehe: number };
	} | null>(null);
	let wendeNr = 0;
	function wendeStarten(r: 1 | -1, wechseln: () => void) {
		const el = rechtsSeite;
		const geht =
			el &&
			passBewegung() &&
			el.offsetLeft > 80 &&
			!matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!geht) {
			wechseln();
			return;
		}
		const alt = el.cloneNode(true) as HTMLElement;
		const lage = {
			links: el.offsetLeft,
			oben: el.offsetTop,
			breite: el.offsetWidth,
			hoehe: el.offsetHeight
		};
		wechseln();
		const n = ++wendeNr;
		void tick().then(() => {
			const neu = r < 0 && rechtsSeite ? (rechtsSeite.cloneNode(true) as HTMLElement) : null;
			wende = { n, richtung: r, alt, neu, lage };
		});
	}

	/*
	 * Jahreszeit des aufgeschlagenen Blatts: die des neuesten Abzeichens darauf,
	 * sonst die von heute. Sie färbt die Stimmung hinter dem Heft und die
	 * Bleistiftskizze unten auf der Seite.
	 */
	const blattZeit = $derived<Jahreszeit>(zeitVon(blatt?.abzeichen.at(-1)?.datum ?? heute));
	// Restliche Plätze des Blatts in Bleistift vorgezeichnet, wie in einem echten Pass.
	const vorgezeichnet = $derived(
		blatt ? Math.max(0, PRO_BLATT - blatt.abzeichen.length - (blatt.frei ? 1 : 0)) : 0
	);

	let gewaehltId = $state<string | null>(null);
	// Antippen öffnet den Dialog zum Abzeichen (User 12.12.); er blättert durch alle sichtbaren.
	const reihe = $derived(blaetter.flatMap((b) => b.abzeichen));
	const gewaehltPos = $derived(reihe.findIndex((a) => a.id === gewaehltId));
	const gewaehlt = $derived(gewaehltPos >= 0 ? reihe[gewaehltPos] : undefined);
	function zeige(pos: number) {
		const a = reihe[pos];
		if (!a) return;
		const i = blattMit(blaetter, a.id);
		if (i !== index) {
			richtung = i > index ? 1 : -1;
			wendeStarten(richtung > 0 ? 1 : -1, () => (gewuenscht = i));
		}
		gewaehltId = a.id;
	}

	function gehe(i: number) {
		const ziel = Math.max(0, Math.min(blaetter.length - 1, i));
		if (ziel === index) return;
		richtung = ziel > index ? 1 : -1;
		wendeStarten(richtung > 0 ? 1 : -1, () => (gewuenscht = ziel));
		gewaehltId = null;
	}
	function filterSetzen(f: PassFilter) {
		filter = f;
		gewuenscht = null;
		gewaehltId = null;
	}
	function finden(id: string) {
		if (gefiltert && !sichtbar.some((a) => a.id === id)) filter = OHNE_FILTER;
		const i = blattMit(blaetter, id);
		if (i < 0) return;
		gehe(i);
		gewaehltId = id;
	}

	/* Steckbrief: erstes und letztes Erlebnis (echte Daten, kein Zähler). */
	const sortiert = $derived([...abzeichen].sort((a, b) => a.datum.localeCompare(b.datum)));
	const erstes = $derived(sortiert[0]);
	const letztes = $derived(sortiert.length > 1 ? sortiert.at(-1) : undefined);
	type Zeile = { was: string; wert: string; icon: IconName };
	const zeilen = $derived.by(() => {
		const z: Zeile[] = [];
		if (angaben.jungschar)
			z.push({ was: 'Jungschar seit', wert: monatJahr(angaben.jungschar), icon: 'calendar' });
		if (angaben.minis) z.push({ was: 'Minis seit', wert: monatJahr(angaben.minis), icon: 'minis' });
		if (!z.length) z.push({ was: 'Dabei seit', wert: monatJahr(seit), icon: 'calendar' });
		if (kind.gruppen) z.push({ was: 'Gruppe', wert: kind.gruppen, icon: 'users' });
		return z;
	});

	const nachbar = (i: number) => {
		const b = blaetter[i];
		if (!b) return '';
		return b.jahr !== blatt.jahr ? jahrText(b.jahr) : `Blatt ${b.nr + 1}`;
	};
	// Lesezeichen je Jahr am Heftrand (bis acht Jahre, sonst reicht der Wegweiser).
	// Satte Bandfarben, weiße Schrift hält überall 4,5:1.
	const LESEZEICHEN = ['#a93226', '#8a5a00', '#23663f', '#2f4f8f', '#7b3b96', '#9c4100'];
</script>

<section class="heft" aria-labelledby={titelId}>
	<div class="lager">
		<!-- Stimmung der Jahreszeit hinter dem Heft: ein Hauch Farbe. -->
		<div class={['stimmung', blattZeit]} aria-hidden="true"></div>
		<div class="brett">
			{#if passBewegung()}<PassFallendes zeit={blattZeit} />{/if}
			<div class="leiste">
				<PassWege
					{blaetter}
					{index}
					{abzeichen}
					{filter}
					{wessen}
					wort="Blatt"
					ton="holz"
					onfilter={filterSetzen}
					ongehe={gehe}
					onfinden={finden}
				/>
			</div>

			<!-- Bleistift auf dem Tisch, nur Stimmung. -->
			<svg class="stift" viewBox="0 0 220 24" aria-hidden="true">
				<path d="M8 12 L30 4 H196 V20 H30 Z" fill="#e8b23a" />
				<path d="M30 4 H196 V9 H30 Z" fill="#f3c95a" />
				<path d="M8 12 L30 4 V20 Z" fill="#f1d7a8" />
				<path d="M8 12 L15 9.4 V14.6 Z" fill="#3b3b3b" />
				<rect x="196" y="4" width="16" height="16" rx="2" fill="#b9b9b9" />
				<rect x="212" y="4" width="8" height="16" rx="3" fill="#e58e9a" />
			</svg>
			{#key blattZeit}
				<!-- Oben links am Heft steckt etwas zur Jahreszeit des Blatts. -->
				<svg class="deko deko-zeit" viewBox="0 0 80 90" aria-hidden="true">
					{#if blattZeit === 'herbst'}
						<path d="M14 50C14 30 26 16 46 13c-1 21-13 36-32 37z" fill="#c8641f" />
						<path
							d="M14 50L36 28M22 42l-3-8M28 36l-1-9M22 42l8 1M28 36l8 0"
							stroke="#8a3c10"
							stroke-width="1.4"
							fill="none"
						/>
						<path d="M30 78C30 64 40 55 54 54c-1 14-11 24-24 24z" fill="#e0a92a" />
						<path d="M30 78L46 62" stroke="#9a6a10" stroke-width="1.4" fill="none" />
					{:else if blattZeit === 'winter'}
						<path d="M20 84L44 10" stroke="#5a3a1c" stroke-width="2.4" stroke-linecap="round" />
						{#each [18, 30, 42, 54, 66] as y, i (y)}
							<path
								d="M{44 - (y - 10) / 3.1} {y}l-14 6M{44 - (y - 10) / 3.1} {y}l12 8"
								stroke="#2f5d3a"
								stroke-width="3.2"
								stroke-linecap="round"
							/>
							{#if i % 2 === 0}<circle
									cx={44 - (y - 10) / 3.1 - 12}
									cy={y + 4}
									r="2.4"
									fill="#fff"
								/>{/if}
						{/each}
						<circle cx="54" cy="70" r="5" fill="#b8302a" /><circle
							cx="60"
							cy="76"
							r="4"
							fill="#d04236"
						/>
					{:else if blattZeit === 'fruehling'}
						<path
							d="M16 86C26 60 34 40 50 14"
							stroke="#4f7d3a"
							stroke-width="2.2"
							fill="none"
							stroke-linecap="round"
						/>
						<path d="M30 56c-10-2-14-10-12-16 8 1 13 8 12 16z" fill="#6aa04a" />
						{#each [[50, 16], [40, 34], [33, 50]] as [x, y] (x)}
							<g transform="translate({x} {y})">
								{#each [0, 72, 144, 216, 288] as w (w)}
									<path
										d="M0 0c-4-3-5-9 0-13 5 4 4 10 0 13z"
										transform="rotate({w})"
										fill="#f7cfdb"
										stroke="#e7a6b9"
										stroke-width="0.7"
									/>
								{/each}
								<circle r="2.6" fill="#f2c94c" />
							</g>
						{/each}
					{:else}
						<path
							d="M30 88C32 60 34 40 40 22"
							stroke="#4f7d3a"
							stroke-width="2.2"
							fill="none"
							stroke-linecap="round"
						/>
						<path d="M34 60c-10-6-12-14-8-20 7 4 10 12 8 20z" fill="#6aa04a" />
						<g transform="translate(40 20)">
							{#each Array.from({ length: 14 }, (_, k) => k * (360 / 14)) as w (w)}
								<ellipse
									cx="0"
									cy="-10"
									rx="3"
									ry="8"
									transform="rotate({w})"
									fill="#fffdf6"
									stroke="#e8dfc8"
									stroke-width="0.6"
								/>
							{/each}
							<circle r="5.5" fill="#f2b632" />
						</g>
					{/if}
				</svg>
			{/key}
			<svg class="deko kompass-deko" viewBox="0 0 80 80" aria-hidden="true">
				<circle cx="40" cy="40" r="36" fill="#b88a3e" />
				<circle cx="40" cy="40" r="31" fill="#f6efdf" stroke="#7a5a24" stroke-width="2" />
				<path
					d="M40 14v6M40 60v6M14 40h6M60 40h6"
					stroke="#7a5a24"
					stroke-width="2"
					stroke-linecap="round"
				/>
				<path d="M40 20L46 40L40 60L34 40Z" fill="#2f3f40" />
				<path d="M40 20L46 40H34Z" fill="#c0392b" />
				<circle cx="40" cy="40" r="3" fill="#b88a3e" />
			</svg>

			<div class="buch">
				<span class="baendchen" aria-hidden="true"></span>
				{#if wende}
					{#key wende.n}
						<PassBlattwende
							richtung={wende.richtung}
							alt={wende.alt}
							neu={wende.neu}
							lage={wende.lage}
							onfertig={() => (wende = null)}
						/>
					{/key}
				{/if}
				<!-- Linke Seite: Steckbrief -->
				<div class="seite links">
					<header class="kopf">
						<svg class="kompass" viewBox="0 0 48 48" aria-hidden="true">
							<circle cx="24" cy="24" r="21" />
							<circle cx="24" cy="24" r="16" class="fein" />
							<path d="M24 9 L28 24 L24 39 L20 24 Z" class="nadel" />
							<path d="M24 9 L28 24 H20 Z" class="nord" />
						</svg>
						<div>
							<p class="marke">Jungschar Hofkirchen</p>
							<h2 id={titelId}>{wessen} Abenteuer-Pass</h2>
						</div>
					</header>

					<div class="ausweis">
						<div class="foto" style:--kind={kind.farbe} aria-hidden="true">
							<span class="klebeband"></span>
							<span class="initiale">{kind.vorname[0]}</span>
						</div>
						<div class="angaben">
							<p class="gehoert">Dieser Pass gehört</p>
							<p class="name">{kind.vorname}</p>
							<dl class="zeilen">
								{#each zeilen as z (z.was)}
									<div>
										<dt><Icon name={z.icon} groesse={15} />{z.was}</dt>
										<dd>{z.wert}</dd>
									</div>
								{/each}
							</dl>
						</div>
					</div>

					{#if erstes}
						<section class="erinnerungen" aria-label="Erinnerungen">
							<p class="abschnitt"><span>Erinnerungen</span></p>
							<ul>
								{#each [letztes && { a: letztes, was: 'Zuletzt erlebt' }, { a: erstes, was: 'Erstes Abenteuer' }].filter((x) => !!x) as e (e.was)}
									<li>
										<button type="button" onclick={() => finden(e.a.id)}>
											<img
												src={asset(abzeichenBild(e.a.motiv ?? e.a.id))}
												alt=""
												width="52"
												height="52"
											/>
											<span class="text">
												<span class="was">{e.was}</span>
												<strong>{ohneTrenner(e.a.titel)}</strong>
												<span class="wann">{tagLang(e.a.datum)}</span>
											</span>
											<Icon name="chevron-right" groesse={18} />
										</button>
									</li>
								{/each}
							</ul>
						</section>
					{/if}

					{#if jahre.length > 1}
						<!-- Jahre wie Lesezeichen, auch am Handy (dort fehlen die Bänder am Rand). -->
						<section class="jahre" aria-label="Jungscharjahre im Pass">
							<p class="abschnitt"><span>Jungscharjahre</span></p>
							<ul>
								{#each steckbriefJahre as j (j)}
									<li>
										<button
											type="button"
											style:--band={bandFarbe(j)}
											aria-pressed={blatt.jahr === j}
											onclick={() => gehe(erstesBlatt(blaetter, j))}
											><span class="band" aria-hidden="true"></span>{jahrText(j)}</button
										>
									</li>
								{/each}
								{#if restJahre.length}
									<li class="mehr-jahre">
										<Klappwahl
											wert={blatt && restJahre.includes(blatt.jahr) ? String(blatt.jahr) : ''}
											optionen={restJahre.map((j) => ({ wert: String(j), text: jahrText(j) }))}
											platzhalter="+{restJahre.length} Jahre"
											aria-label="Weitere Jungscharjahre"
											onwahl={(w) => gehe(erstesBlatt(blaetter, Number(w)))}
										/>
									</li>
								{/if}
							</ul>
						</section>
					{/if}

					<div class="unterschrift">
						<blockquote class="motto">
							<p>Hier steht, was {kind.vorname} bei der Jungschar erlebt hat.</p>
							<footer>Jedes Abzeichen ist ein Erlebnis, kein Fleißpunkt.</footer>
						</blockquote>
						<svg class="stempel" viewBox="0 0 120 120" aria-hidden="true">
							<defs>
								<path id="rund-{uid}" d="M60 60 m-41 0 a41 41 0 1 1 82 0 a41 41 0 1 1 -82 0" />
							</defs>
							<circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" stroke-width="3" />
							<circle cx="60" cy="60" r="31" fill="none" stroke="currentColor" stroke-width="1.5" />
							<text font-size="10.5" font-weight="700" letter-spacing="2.2" fill="currentColor"
								><textPath href="#rund-{uid}">JUNGSCHAR ✦ HOFKIRCHEN ✦ ABENTEUER ✦</textPath></text
							>
							<path d="M60 36 L65 60 L60 84 L55 60 Z" fill="currentColor" />
							<path
								d="M36 60 L60 55 L84 60 L60 65 Z"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
							/>
						</svg>
					</div>

					<div class="fuss">
						<span class="seitenzahl">Seite 1</span>
					</div>
				</div>

				<!-- Rechte Seite: ein Blatt Aufnäher -->
				<div class="seite rechts" bind:this={rechtsSeite}>
					<div class="blatt-kopf">
						<h3>Jungscharjahr {jahrText(blatt.jahr)}</h3>
						<span class="seitenzahl"
							>{#if blatt.imJahr > 1}Blatt {blatt.nr + 1} von {blatt.imJahr}{:else}Seite {index +
									2}{/if}</span
						>
					</div>

					{#key index}
						<ul class="plaetze" style:--richtung={richtung}>
							{#each blatt.abzeichen as a, i (a.id)}
								<li>
									<button
										type="button"
										class="platz"
										class:gewaehlt={gewaehltId === a.id}
										aria-haspopup="dialog"
										onclick={() => (gewaehltId = a.id)}
									>
										<span class="bild" style:--neigung="{neigung(i)}deg" style:--i={i}>
											<span class="naht" aria-hidden="true"></span>
											<img
												src={asset(abzeichenBild(a.motiv ?? a.id))}
												alt=""
												width="96"
												height="96"
											/>
											{#if istNeu(a)}
												<span
													class="glanz"
													aria-hidden="true"
													style:mask-image="url({asset(abzeichenBild(a.motiv ?? a.id))})"
												></span>
											{/if}
										</span>
										{#if istNeu(a)}<span class="neu-marke" aria-hidden="true">Neu</span>{/if}
										<span class="titel"
											>{a.titel}{#if istNeu(a)}<span class="unsichtbar">, neu</span>{/if}</span
										>
										<span class="datum" style:--drehung="{-neigung(i + 3)}deg"
											>{stempelDatum(a.datum)}</span
										>
									</button>
								</li>
							{/each}
							{#if blatt.frei}
								<li class="platz frei">
									<span class="bild"
										><img src={asset(abzeichenBild('frei'))} alt="" width="96" height="96" /></span
									>
									<span class="titel">noch frei</span>
									<span class="datum">BALD</span>
								</li>
							{/if}
							{#each { length: vorgezeichnet }, i (i)}
								<li class="vorgezeichnet" aria-hidden="true">
									<svg viewBox="0 0 100 100">
										<path
											d="M50 9c23 1 41 18 41 41 0 24-19 42-42 41C26 90 9 72 10 49 11 27 28 9 52 10"
										/>
										<path class="zart" d="M50 15c19 0 35 15 35 35s-16 35-36 35" />
									</svg>
								</li>
							{/each}
						</ul>
					{/key}

					<p class="zettel">
						{#if blatt.abzeichen.length}
							<Icon name="sparkles" groesse={16} /> Tippe auf ein Abzeichen und erlebe es noch einmal.
						{:else if abzeichen.length}
							In diesem Jungscharjahr wartet das erste Abzeichen noch.
						{:else}
							Das erste Abzeichen wartet schon auf das erste Erlebnis.
						{/if}
					</p>

					<!-- Bleistiftskizze zur Jahreszeit des Blatts, nur Stimmung. -->
					<svg class="skizze" viewBox="0 0 400 70" aria-hidden="true">
						<path d="M0 58 C60 40 110 44 160 54 S270 66 330 48 S390 40 400 44" />
						<path class="zart" d="M0 64 C80 56 150 60 220 64 S340 60 400 58" />
						<path d="M250 56 l18-28 l18 28 M268 28 v28 M262 56 l6-10 l6 10" />
						<path d="M70 50 v-16 M62 40 l8-10 l8 10 M64 34 l6-8 l6 8" />
						{#if blattZeit === 'winter'}
							<path d="M340 10 v20 M331 15 l18 10 M331 25 l18-10" />
							<path class="zart" d="M120 20 v8 M116 24 h8 M190 12 v8 M186 16 h8" />
						{:else if blattZeit === 'fruehling'}
							<circle cx="340" cy="20" r="4" />
							<path d="M340 14 c0-6 7-6 6 0 c6-1 6 6 0 6 c1 6-6 6-6 0 c-6 1-6-6 0-6 M340 26 v24" />
							<path class="zart" d="M150 48 c4-8 10-8 12 0 M180 52 c3-6 8-6 10 0" />
						{:else if blattZeit === 'herbst'}
							<path d="M330 30 c0-14 10-22 24-24 c-1 14-10 24-24 24z M330 30 l14-14" />
							<path class="zart" d="M150 22 c4 2 6 6 4 10 M200 30 c4 1 6 5 5 9" />
						{:else}
							<circle cx="340" cy="22" r="9" />
							<path
								d="M340 5 v5 M340 34 v5 M323 22 h5 M352 22 h5 M328 10 l4 4 M348 30 l4 4 M352 10 l-4 4 M332 30 l-4 4"
							/>
						{/if}
					</svg>
					{#if blaetter.length > 1}
						<nav class="umblaettern" aria-label="Im Heft blättern">
							<button
								type="button"
								disabled={index === 0}
								aria-label={index > 0
									? `Zurückblättern zu ${nachbar(index - 1)}`
									: 'Zurückblättern'}
								onclick={() => gehe(index - 1)}
							>
								<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
								<span>{nachbar(index - 1)}</span>
							</button>
							{#if blaetter.length <= 7}
								<span class="punkte" aria-hidden="true">
									{#each blaetter, i (i)}<span class:an={i === index}></span>{/each}
								</span>
							{/if}
							<button
								type="button"
								disabled={index === blaetter.length - 1}
								aria-label={index < blaetter.length - 1
									? `Weiterblättern zu ${nachbar(index + 1)}`
									: 'Weiterblättern'}
								onclick={() => gehe(index + 1)}
							>
								<span>{nachbar(index + 1)}</span>
								<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
							</button>
						</nav>
					{/if}
				</div>

				{#if jahre.length > 1 && jahre.length <= 8}
					<div class="lesezeichen" role="group" aria-label="Jungscharjahr aufschlagen">
						{#each [...fensterJahre].reverse() as j (j)}
							<button
								type="button"
								style:--band={bandFarbe(j)}
								aria-pressed={blatt.jahr === j}
								aria-label="Jungscharjahr {jahrText(j)} aufschlagen"
								onclick={() => gehe(erstesBlatt(blaetter, j))}>{jahrText(j).slice(2)}</button
							>
						{/each}
					</div>
				{/if}
			</div>
		</div>
	</div>

	<PassAbzeichenDialog
		abzeichen={gewaehlt}
		neu={!!gewaehlt && istNeu(gewaehlt)}
		onschliessen={() => (gewaehltId = null)}
		onvorher={gewaehltPos > 0 ? () => zeige(gewaehltPos - 1) : undefined}
		onnachher={gewaehltPos >= 0 && gewaehltPos < reihe.length - 1
			? () => zeige(gewaehltPos + 1)
			: undefined}
	/>
</section>

<style>
	/*
	 * Papier bleibt Papier, auch im Dunkelmodus: feste helle Flächen mit fester
	 * dunkler Schrift (keine Rollen-Tokens als Schrift auf festem Papier).
	 */
	.heft {
		container: heft / inline-size;
		flex: 1;
		display: flex;
		flex-direction: column;
		--tinte: #15282a;
		--tinte-leise: #4e6567;
		--tinte-braun: #6e5226;
		--stempel: #2f4f8f;
		--petrol: #0b4a50;
		--papier-l: #f6efdf;
		--papier-r: #fbf6ea;
	}

	/*
	 * Das Heft liegt direkt in der Landschaft der Seite (User 12.12.: kein
	 * Holztisch). Kompass, Blätter und Bleistift liegen am Heftrand und hängen
	 * fest am Heft, damit beim Kindwechsel nichts verrutscht.
	 */
	.lager {
		position: relative;
		flex: 1;
		display: flex;
		justify-content: center;
		align-items: flex-start;
		/* Unten bleibt der Lagerplatz der Landschaft frei, wie auf der Startseite. */
		padding: 4px clamp(8px, 2vw, 32px) 300px;
	}
	.brett {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: clamp(14px, 1.6vw, 20px);
		width: min(100%, 1200px);
	}
	.leiste {
		width: 100%;
	}
	.stift,
	.deko {
		position: absolute;
		z-index: 2;
		pointer-events: none;
	}
	.stift {
		right: 7%;
		bottom: -16px;
		width: 168px;
		rotate: -4deg;
		filter: drop-shadow(0 5px 3px rgb(0 0 0 / 0.4));
	}
	.deko {
		filter: drop-shadow(0 5px 4px rgb(0 0 0 / 0.35));
	}
	/* Jahreszeiten-Zweig steckt oben links zwischen Einband und Seite. */
	.deko.deko-zeit {
		left: -30px;
		top: 70px;
		width: 66px;
		rotate: -14deg;
		animation: zweig-rein 0.7s ease-out both;
	}
	@keyframes zweig-rein {
		from {
			opacity: 0;
			translate: -10px -6px;
		}
	}
	/* Kompass liegt halb auf der unteren linken Ecke. */
	.deko.kompass-deko {
		left: -30px;
		bottom: -26px;
		width: 76px;
		rotate: -12deg;
	}

	.buch {
		position: relative;
		display: grid;
		grid-template-columns: 1fr 1fr;
		width: 100%;
		margin: 0 auto;
		/* Fester Einband aus Leinen, an den Rändern etwas größer als die Seiten. */
		padding: 12px 16px 16px;
		box-sizing: border-box;
		border-radius: 14px 14px 18px 18px;
		background:
			linear-gradient(
				90deg,
				transparent calc(50% - 22px),
				rgb(0 0 0 / 0.35) 50%,
				transparent calc(50% + 22px)
			),
			repeating-linear-gradient(0deg, rgb(255 255 255 / 0.035) 0 1px, transparent 1px 3px),
			repeating-linear-gradient(90deg, rgb(0 0 0 / 0.06) 0 1px, transparent 1px 3px),
			linear-gradient(160deg, #13606a, #0b4a50 45%, #083a3f);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.18),
			inset 0 -3px 6px rgb(0 0 0 / 0.3),
			0 2px 0 #062d31,
			0 30px 50px -20px rgb(5 15 10 / 0.7),
			0 10px 18px -6px rgb(5 15 10 / 0.35);
	}
	/* Ziernaht rund um den Einband. */
	.buch::before {
		content: '';
		position: absolute;
		inset: 5px;
		border: 1.5px dashed rgb(240 220 170 / 0.35);
		border-radius: 10px 10px 13px 13px;
		pointer-events: none;
	}
	/* Lesebändchen schaut unten aus der Heftmitte heraus. */
	.baendchen {
		position: absolute;
		z-index: 0;
		top: calc(100% - 70px);
		left: calc(50% + 10px);
		width: 10px;
		height: 104px;
		background:
			repeating-linear-gradient(90deg, rgb(255 255 255 / 0.08) 0 1px, transparent 1px 3px),
			linear-gradient(90deg, #7d1f17, #b23a2c 45%, #8e271d);
		clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 9px), 0 100%);
		filter: drop-shadow(1px 2px 1px rgb(0 0 0 / 0.3));
		opacity: 0.92;
		pointer-events: none;
	}
	.seite {
		position: relative;
		box-sizing: border-box;
		/*
		 * Feste Heftgröße, egal wie viel drinsteht (User 12.12.), und so hoch,
		 * dass Leiste und Heft auf einen Blick in den Bildschirm passen.
		 */
		min-height: clamp(560px, calc(100svh - 190px), 680px);
		display: flex;
		flex-direction: column;
		gap: 16px;
		color: var(--tinte);
	}
	/* Warmes Lampenlicht fällt über beide Seiten, zur Mitte hin dunkler (Falz). */
	.seite::after {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		border-radius: inherit;
	}
	.links {
		padding: 34px 40px 24px 44px;
		background:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='3'/%3E%3CfeColorMatrix values='0 0 0 0 0.45  0 0 0 0 0.35  0 0 0 0 0.2  0 0 0 0.09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23p)'/%3E%3C/svg%3E"),
			var(--papier-l);
		border-radius: 6px 0 0 6px;
		/* Seitenkanten: gestapelte Blätter am Außenrand. */
		box-shadow:
			-1px 1px 0 #efe6d1,
			-2px 2px 0 #d6c8a9,
			-3px 3px 0 #f1e8d4,
			-4px 4px 0 #cfc09f,
			-5px 5px 0 #ebe0c9,
			-6px 6px 4px rgb(0 0 0 / 0.25);
	}
	.links::after {
		background:
			radial-gradient(ellipse 90% 70% at 10% 0%, rgb(255 214 150 / 0.3), transparent 70%),
			linear-gradient(to left, rgb(60 40 10 / 0.24), transparent 9%);
	}
	.rechts {
		padding: 36px 40px 22px 46px;
		background:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='3'/%3E%3CfeColorMatrix values='0 0 0 0 0.45  0 0 0 0 0.35  0 0 0 0 0.2  0 0 0 0.09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23p)'/%3E%3C/svg%3E"),
			var(--papier-r);
		border-radius: 0 6px 6px 0;
		box-shadow:
			1px 1px 0 #f3ebd8,
			2px 2px 0 #d9cbad,
			3px 3px 0 #f4ecda,
			4px 4px 0 #d2c3a3,
			5px 5px 0 #eee4ce,
			6px 6px 4px rgb(0 0 0 / 0.25);
	}
	.rechts::after {
		background:
			linear-gradient(115deg, rgb(255 214 150 / 0.14), transparent 45%, rgb(40 20 0 / 0.12)),
			linear-gradient(to right, rgb(60 40 10 / 0.22), transparent 9%);
	}

	/* Kopf der linken Seite: Kompass-Siegel, Marke, Titel. */
	.kopf {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.kompass {
		flex: none;
		width: 52px;
		height: 52px;
		fill: none;
		stroke: var(--petrol);
		stroke-width: 2;
	}
	.kompass .fein {
		stroke-width: 1;
		stroke-dasharray: 2 3;
	}
	.kompass .nadel {
		fill: var(--petrol);
		stroke: none;
	}
	.kompass .nord {
		fill: #c0392b;
		stroke: none;
	}
	.marke {
		margin: 0 0 2px;
		font-size: 11.5px;
		font-weight: 700;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--tinte-braun);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(26px, 2.5cqi, 36px);
		line-height: 1.1;
		color: var(--petrol);
		text-wrap: balance;
	}

	/* Ausweis: Foto mit Klebeband, daneben die Angaben wie in einem Pass. */
	.ausweis {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 24px;
		align-items: start;
		padding: 22px 24px 20px;
		background:
			linear-gradient(rgb(255 255 255 / 0.55), rgb(255 255 255 / 0.25)),
			repeating-linear-gradient(-45deg, transparent 0 9px, rgb(161 125 73 / 0.05) 9px 10px), #fffaf0;
		border: 1px solid #e4d6b6;
		border-radius: 14px;
		box-shadow:
			0 1px 0 #fff inset,
			0 10px 22px -16px rgb(60 40 10 / 0.5);
	}
	.foto {
		position: relative;
		flex: none;
		width: 100px;
		height: 120px;
		margin-top: 4px;
		padding: 7px 7px 22px;
		box-sizing: border-box;
		background: #fff;
		rotate: -3deg;
		box-shadow:
			0 10px 16px -8px rgb(60 40 10 / 0.45),
			0 0 0 1px rgb(60 40 10 / 0.08);
	}
	.foto .initiale {
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		background:
			radial-gradient(circle at 30% 20%, rgb(255 255 255 / 0.35), transparent 55%),
			radial-gradient(circle at 50% 120%, rgb(0 0 0 / 0.25), transparent 60%), var(--kind);
		color: #fff;
		font-family: var(--schrift-anzeige);
		font-size: 44px;
		text-shadow: 0 2px 4px rgb(0 0 0 / 0.25);
	}
	.klebeband {
		position: absolute;
		top: -10px;
		left: 50%;
		width: 54px;
		height: 18px;
		translate: -50% 0;
		rotate: 5deg;
		background: rgb(240 220 160 / 0.82);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.1);
		clip-path: polygon(3% 0, 97% 6%, 100% 92%, 0 100%);
	}
	.angaben {
		min-width: 0;
	}
	.gehoert {
		margin: 0;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--tinte-braun);
	}
	.name {
		margin: 0 0 12px;
		font-family: 'Patrick Hand', var(--schrift-anzeige);
		font-size: 38px;
		line-height: 1;
		color: var(--petrol);
	}
	.zeilen {
		margin: 0;
		display: grid;
		gap: 0;
	}
	.zeilen div {
		display: grid;
		grid-template-columns: minmax(118px, auto) minmax(0, 1fr);
		gap: 12px;
		align-items: baseline;
		padding: 7px 0;
		border-top: 1px dashed #e0cfa8;
	}
	.zeilen dt {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		font-size: 12.5px;
		color: var(--tinte-leise);
	}
	.zeilen dt :global(svg) {
		flex: none;
		color: var(--tinte-braun);
		translate: 0 1px;
	}
	.zeilen dd {
		margin: 0;
		font-size: 15px;
		font-weight: 700;
		line-height: 1.3;
	}

	/* Erinnerungen: zwei Karten mit Aufnäher, Pfeil zeigt den Sprung. */
	.abschnitt {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 0 0 10px;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--tinte-braun);
	}
	.abschnitt::after {
		content: '';
		flex: 1;
		border-top: 1px solid #e0cfa8;
	}
	.erinnerungen ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.erinnerungen button {
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		min-height: 76px;
		padding: 10px 12px 10px 10px;
		border: 1px solid #e6d8b8;
		border-radius: 14px;
		background: rgb(255 252 244 / 0.85);
		color: var(--tinte);
		font: inherit;
		text-align: left;
		cursor: pointer;
		box-shadow: 0 6px 14px -12px rgb(60 40 10 / 0.6);
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.erinnerungen button:hover {
		background: #fff;
		border-color: #cdb582;
	}
	.erinnerungen button > :global(svg) {
		flex: none;
		margin-left: auto;
		color: #b39a68;
	}
	.erinnerungen img {
		flex: none;
		width: 52px;
		height: 52px;
		filter: drop-shadow(0 2px 2px rgb(60 40 10 / 0.25));
	}
	.erinnerungen .text {
		display: flex;
		flex-direction: column;
		gap: 1px;
		min-width: 0;
	}
	.erinnerungen .was {
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--tinte-braun);
	}
	.erinnerungen strong {
		font-size: 15.5px;
		line-height: 1.2;
	}
	.erinnerungen .wann {
		font-size: 12.5px;
		color: var(--tinte-leise);
	}

	/* Leitsatz in Handschrift. */
	.jahre ul {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.jahre button {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		box-sizing: border-box;
		height: 100%;
		padding: 0 12px 0 0;
		overflow: hidden;
		border: 1px solid rgb(120 90 40 / 0.18);
		border-radius: 8px;
		background: rgb(255 252 244 / 0.7);
		color: var(--tinte);
		font: inherit;
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	/* Kleines Band in der Jahresfarbe, wie das Lesezeichen am Rand. */
	.mehr-jahre {
		--klapp-feld: rgb(255 252 244 / 0.7);
		--klapp-rahmen: transparent;
		--klapp-hoehe: 40px;
		--klapp-rand: rgb(120 90 40 / 0.18);
		--klapp-tinte: var(--tinte);
		--klapp-liste: #fffdf6;
		font-size: 13px;
	}
	/* Gleich hoch wie die Jahresbänder, damit die Seite nie wächst. */
	.jahre li {
		display: flex;
		height: 38px;
	}
	.mehr-jahre :global(.klapp) {
		box-sizing: border-box;
		min-height: 0;
		height: 100%;
		border-radius: 8px;
	}
	.jahre .band {
		align-self: stretch;
		width: 10px;
		background: var(--band);
		clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%);
	}
	.jahre button:hover {
		background: #fffdf6;
	}
	.jahre button[aria-pressed='true'] {
		border-color: var(--band);
		background: #fffdf6;
		box-shadow: inset 0 0 0 1px var(--band);
	}
	.jahre button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.motto {
		margin: 0;
		padding: 2px 0 2px 16px;
		border-left: 3px solid #e0b860;
	}
	.motto p {
		margin: 0;
		font-family: 'Patrick Hand', var(--schrift-anzeige);
		font-size: 21px;
		line-height: 1.25;
		color: #2f3f40;
	}
	.motto footer {
		margin-top: 4px;
		font-size: 13px;
		color: var(--tinte-leise);
	}
	/* Unten im Fluss: rutscht mit, wenn die Seite voll wird, überlappt nie. */
	/* Stempel neben dem Motto wie neben einer Unterschrift: kostet keine eigene Zeile. */
	.unterschrift {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
	}
	.unterschrift .stempel {
		flex: none;
	}
	.fuss {
		margin-top: auto;
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		pointer-events: none;
	}
	.seitenzahl {
		font-size: 12px;
		letter-spacing: 0.1em;
		color: var(--tinte-braun);
	}
	.stempel {
		width: 96px;
		height: 96px;
		color: var(--stempel);
		rotate: -12deg;
		opacity: 0.72;
		mix-blend-mode: multiply;
	}

	.blatt-kopf {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
	}
	h3 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 28px;
		color: var(--petrol);
	}

	.plaetze {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 14px 12px;
		animation: umblaettern 0.35s ease-out;
	}
	@keyframes umblaettern {
		from {
			opacity: 0;
			translate: calc(var(--richtung, 1) * 18px) 0;
		}
	}
	.platz {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		width: 100%;
		min-height: 44px;
		padding: 6px 4px 8px;
		border: 2px solid transparent;
		border-radius: 14px;
		background: transparent;
		color: var(--tinte);
		font: inherit;
		text-align: center;
		cursor: pointer;
		position: relative;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	button.platz:hover {
		background: rgb(255 255 255 / 0.55);
	}
	.platz.gewaehlt {
		background: rgb(255 255 255 / 0.75);
		border-color: #007883;
	}
	button.platz:focus-visible,
	.erinnerungen button:focus-visible,
	.umblaettern button:focus-visible,
	.lesezeichen button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.bild {
		position: relative;
		display: block;
		width: 96px;
		height: 96px;
		margin-top: 6px;
		rotate: var(--neigung, 0deg);
		animation: aufnaehen 0.55s cubic-bezier(0.3, 1.45, 0.5, 1) calc(0.1s + var(--i, 0) * 0.09s)
			backwards;
	}
	.bild img {
		display: block;
		width: 96px;
		height: 96px;
		filter: drop-shadow(0 3px 2px rgb(60 40 10 / 0.28));
	}
	/* Naht rund um den Aufnäher. */
	.naht {
		position: absolute;
		inset: -6px;
		border: 2px dashed #a17d49;
		border-radius: 50%;
		opacity: 0.6;
	}
	@keyframes aufnaehen {
		from {
			opacity: 0;
			scale: 0.5;
			rotate: calc(var(--neigung, 0deg) - 30deg);
		}
	}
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
		animation: glanz 1.1s ease-in-out calc(0.75s + var(--i, 0) * 0.09s) both;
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
		right: 8%;
		padding: 3px 9px;
		border-radius: var(--radius-pille);
		background: #fdc638;
		color: var(--tinte);
		font-size: 11px;
		font-weight: 700;
		line-height: 1.3;
		box-shadow: 0 2px 4px rgb(0 0 0 / 0.15);
		animation: marke 0.35s cubic-bezier(0.3, 1.6, 0.5, 1) 0.9s backwards;
	}
	@keyframes marke {
		from {
			opacity: 0;
			scale: 0.4;
		}
	}
	.titel {
		font-size: 15px;
		font-weight: 700;
		line-height: 1.2;
		hyphens: manual;
		overflow-wrap: anywhere;
	}
	.datum {
		display: inline-block;
		padding: 3px 8px;
		border: 2px solid var(--stempel);
		border-radius: 4px;
		color: var(--stempel);
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.1em;
		rotate: var(--drehung, 0deg);
		opacity: 0.85;
	}
	.frei {
		cursor: default;
		color: #5d7173;
	}
	.frei .bild img {
		opacity: 0.7;
		filter: none;
	}
	.frei .titel {
		font-weight: 500;
	}
	.frei .datum {
		border-style: dashed;
		border-color: #a9b6b7;
		color: #4e6567;
		opacity: 1;
	}

	.zettel {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		padding: 10px 14px;
		border-radius: 10px;
		background: rgb(255 255 255 / 0.5);
		font-size: 14px;
		color: var(--tinte-leise);
	}
	.zettel :global(svg) {
		flex: none;
		color: #c58f0f;
	}

	.umblaettern {
		margin-top: auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding-top: 10px;
		border-top: 1px dashed #d8c7a2;
	}
	.umblaettern button {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-width: 44px;
		min-height: 44px;
		padding: 0 14px;
		border: 0;
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--tinte-leise);
		font: inherit;
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			color 0.15s;
	}
	.umblaettern button:hover:not(:disabled) {
		background: rgb(1 154 170 / 0.1);
		color: var(--petrol);
	}
	.umblaettern button:disabled {
		visibility: hidden;
	}
	.umblaettern svg {
		width: 18px;
		height: 18px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.punkte {
		display: flex;
		gap: 6px;
	}
	.punkte span {
		width: 8px;
		height: 8px;
		border-radius: var(--radius-pille);
		background: #d8c7a2;
		transition: width 0.2s;
	}
	.punkte span.an {
		width: 22px;
		background: #007883;
	}

	/* Lesezeichen-Bänder je Jahr am rechten Heftrand. */
	.lesezeichen {
		position: absolute;
		top: 40px;
		left: 100%;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.lesezeichen button {
		min-width: 44px;
		min-height: 44px;
		padding: 0 10px 0 8px;
		border: 0;
		border-radius: 0 8px 8px 0;
		background: var(--band);
		color: #fff;
		font: inherit;
		font-size: 12px;
		font-weight: 700;
		text-shadow: 0 1px 1px rgb(0 0 0 / 0.35);
		box-shadow: 2px 3px 6px rgb(0 0 0 / 0.35);
		cursor: pointer;
		filter: brightness(0.82);
		transition:
			padding 0.2s,
			filter 0.2s;
	}
	.lesezeichen button[aria-pressed='true'] {
		padding-right: 18px;
		filter: none;
	}
	.lesezeichen button:hover {
		filter: none;
	}

	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* Vorgezeichnete Plätze: Bleistiftkreise, die auf ihr Abzeichen warten. */
	.vorgezeichnet {
		display: grid;
		justify-items: center;
		align-content: start;
		padding-top: 4px;
	}
	.vorgezeichnet svg {
		width: 78%;
		max-width: 96px;
		aspect-ratio: 1;
		fill: none;
		stroke: #8f846f;
		stroke-width: 1.4;
		stroke-linecap: round;
		opacity: 0.45;
	}
	.vorgezeichnet .zart,
	.skizze .zart {
		stroke-width: 0.8;
		opacity: 0.6;
	}
	/* Bleistiftskizze unten auf der Seite. */
	.skizze {
		margin-top: auto;
		width: 100%;
		height: auto;
		max-height: 70px;
		fill: none;
		stroke: #8f846f;
		stroke-width: 1.3;
		stroke-linecap: round;
		stroke-linejoin: round;
		opacity: 0.5;
	}
	.skizze + .umblaettern {
		margin-top: 6px;
	}

	.buch {
		perspective: 2400px;
	}

	/* Stimmung der Jahreszeit hinter dem Heft. */
	.stimmung {
		position: absolute;
		inset: -260px 0 0;
		z-index: -1;
		overflow: hidden;
		pointer-events: none;
		--hauch: transparent;
		background: radial-gradient(ellipse 70% 50% at 50% 20%, var(--hauch), transparent 70%);
		transition: background 0.8s;
	}
	.stimmung.herbst {
		--hauch: rgb(230 140 60 / 0.16);
	}
	.stimmung.winter {
		--hauch: rgb(220 236 255 / 0.18);
	}
	.stimmung.fruehling {
		--hauch: rgb(170 220 140 / 0.14);
	}
	.stimmung.sommer {
		--hauch: rgb(255 214 110 / 0.16);
	}

	/* Am Handy: Steckbrief über dem Blatt, zwei Aufnäher je Reihe. */
	/* Schmale Doppelseite (PC mit Seitenleiste, Tablet): enger gesetzt. */
	/* Schmal: nur der Kompass bleibt am Rand. */
	@container heft (max-width: 999px) {
		.deko-zeit {
			display: none;
		}
	}
	/* Schmale Doppelseite: Erinnerungen untereinander; die Jahresbänder links
	   ersetzen die Lesezeichen, die sonst über den Bildschirmrand ragen. */
	@container heft (max-width: 1099px) {
		.erinnerungen ul {
			grid-template-columns: 1fr;
		}
		.lesezeichen {
			display: none;
		}
	}
	/* Breit genug für Lesezeichen: rechts und links gleich viel Platz dafür lassen. */
	@container heft (min-width: 1100px) {
		.brett {
			width: min(calc(100% - 100px), 1200px);
		}
	}
	/* Breite Doppelseite: größere Aufnäher, mehr Luft. */
	@container heft (min-width: 1300px) {
		.bild,
		.bild img {
			width: 104px;
			height: 104px;
		}
	}
	@container heft (max-width: 999px) {
		.links {
			padding: 32px 28px 26px 34px;
		}
		.rechts {
			padding: 30px 26px 18px 30px;
		}
		h2 {
			font-size: 34px;
		}
		h3 {
			font-size: 23px;
		}
		.blatt-kopf {
			flex-wrap: wrap;
			row-gap: 2px;
		}
		.ausweis {
			padding: 14px;
			gap: 14px;
		}
		.foto {
			width: 70px;
			height: 82px;
		}
		.erinnerungen ul {
			grid-template-columns: 1fr;
		}
		.bild,
		.bild img {
			width: 80px;
			height: 80px;
		}
		.plaetze {
			gap: 10px 6px;
		}
		.titel {
			font-size: 14px;
		}
	}
	/* Handy: Steckbrief über dem Blatt, zwei Aufnäher je Reihe. */
	@container heft (max-width: 759px) {
		.buch {
			grid-template-columns: 1fr;
			gap: 14px;
			padding: 0;
			background: none;
			box-shadow: none;
		}
		.buch::before {
			display: none;
		}
		.seite {
			min-height: 0;
			box-shadow:
				0 22px 40px -18px rgb(0 0 0 / 0.7),
				0 4px 10px rgb(0 0 0 / 0.25);
		}
		.links {
			padding: 24px 20px 20px 26px;
			border-radius: 10px;
		}
		.rechts {
			padding: 22px 16px 14px;
			border-radius: 10px;
		}
		.links::after,
		.rechts::after {
			background: linear-gradient(115deg, rgb(255 214 150 / 0.18), transparent 45%);
		}
		.plaetze {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.lesezeichen,
		.stift,
		.deko,
		.baendchen,
		.buch > :global(.blattwende),
		.buch > :global(.blattwende) {
			display: none;
		}
		.erinnerungen ul {
			grid-template-columns: 1fr;
		}
		.stempel {
			width: 84px;
			height: 84px;
		}
		.fuss {
			position: static;
		}
	}
	@container heft (max-width: 420px) {
		.ausweis {
			padding: 14px;
			gap: 14px;
		}
		.foto {
			width: 70px;
			height: 82px;
		}
		h3 {
			font-size: 23px;
		}
		.ausweis {
			grid-template-columns: 58px 1fr;
			align-items: start;
		}
		.foto {
			width: 58px;
			height: 68px;
		}
		.foto .initiale {
			font-size: 30px;
		}
		.klebeband {
			top: -7px;
			width: 36px;
			height: 12px;
		}
		.zeilen div {
			grid-template-columns: 1fr;
			gap: 2px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.buch > :global(.blattwende),
		.buch > :global(.blattwende),
		.deko-zeit {
			animation: none;
		}
		.buch > :global(.blattwende),
		.buch > :global(.blattwende) {
			display: none;
		}
		.plaetze,
		.bild,
		.glanz,
		.neu-marke {
			animation: none;
		}
	}

	/*
	 * Nachtfassung (13.12., User: Dunkelmodus überall): dunkles Papier im Ton
	 * des Petrol-Einbands, helle Tinte; Einband, Aufnäher und Stempel bleiben.
	 */
	:global(:root[data-modus='dunkel']) .heft {
		--tinte: #e6eeed;
		--tinte-leise: #a8babb;
		--tinte-braun: #d6b985;
		--stempel: #a9bdf0;
		--petrol: #8fd0d3;
		--papier-l: #1c2b2d;
		--papier-r: #203133;
	}
	:global(:root[data-modus='dunkel']) .links {
		box-shadow:
			-1px 1px 0 #172426,
			-2px 2px 0 #0f1a1b,
			-3px 3px 0 #1a2829,
			-4px 4px 0 #0d1617,
			-5px 5px 0 #182526,
			-6px 6px 4px rgb(0 0 0 / 0.4);
	}
	:global(:root[data-modus='dunkel']) .rechts {
		box-shadow:
			1px 1px 0 #172426,
			2px 2px 0 #0f1a1b,
			3px 3px 0 #1a2829,
			4px 4px 0 #0d1617,
			5px 5px 0 #182526,
			6px 6px 4px rgb(0 0 0 / 0.4);
	}
	:global(:root[data-modus='dunkel']) .links::after {
		background:
			radial-gradient(ellipse 90% 70% at 10% 0%, rgb(255 214 150 / 0.06), transparent 70%),
			linear-gradient(to left, rgb(0 0 0 / 0.35), transparent 9%);
	}
	:global(:root[data-modus='dunkel']) .rechts::after {
		background:
			linear-gradient(115deg, rgb(255 214 150 / 0.04), transparent 45%, rgb(0 0 0 / 0.15)),
			linear-gradient(to right, rgb(0 0 0 / 0.32), transparent 9%);
	}
	:global(:root[data-modus='dunkel']) .ausweis {
		background: linear-gradient(rgb(255 255 255 / 0.04), transparent), #24373a;
		border-color: #34494b;
		box-shadow: 0 10px 22px -16px rgb(0 0 0 / 0.7);
	}
	:global(:root[data-modus='dunkel']) .foto {
		background: #3a4c4e;
		box-shadow:
			0 10px 16px -8px rgb(0 0 0 / 0.6),
			0 0 0 1px rgb(0 0 0 / 0.2);
	}
	:global(:root[data-modus='dunkel']) .klebeband {
		background: rgb(214 190 130 / 0.55);
	}
	:global(:root[data-modus='dunkel']) .zeilen div {
		border-top-color: #3c5254;
	}
	:global(:root[data-modus='dunkel']) .abschnitt::after {
		border-top-color: #3c5254;
	}
	:global(:root[data-modus='dunkel']) .erinnerungen button {
		border-color: #34494b;
		background: rgb(255 255 255 / 0.04);
		box-shadow: none;
	}
	:global(:root[data-modus='dunkel']) .erinnerungen button:hover {
		background: rgb(255 255 255 / 0.08);
		border-color: #5a7375;
	}
	:global(:root[data-modus='dunkel']) .erinnerungen button > :global(svg) {
		color: #c9a96a;
	}
	:global(:root[data-modus='dunkel']) .jahre button {
		border-color: rgb(255 255 255 / 0.12);
		background: rgb(255 255 255 / 0.05);
	}
	:global(:root[data-modus='dunkel']) .jahre button:hover,
	:global(:root[data-modus='dunkel']) .jahre button[aria-pressed='true'] {
		background: #2b3f42;
	}
	:global(:root[data-modus='dunkel']) .mehr-jahre {
		--klapp-feld: rgb(255 255 255 / 0.05);
		--klapp-rand: rgb(255 255 255 / 0.12);
		--klapp-liste: #24373a;
	}
	:global(:root[data-modus='dunkel']) .motto {
		border-left-color: #b8963f;
	}
	:global(:root[data-modus='dunkel']) .motto p {
		color: #d5dfde;
	}
	:global(:root[data-modus='dunkel']) button.platz:hover {
		background: rgb(255 255 255 / 0.06);
	}
	:global(:root[data-modus='dunkel']) .platz.gewaehlt {
		background: rgb(255 255 255 / 0.1);
		border-color: #5fc4cb;
	}
	:global(:root[data-modus='dunkel']) .naht {
		border-color: #8a6e45;
	}
	:global(:root[data-modus='dunkel']) .frei {
		color: #93a5a6;
	}
	:global(:root[data-modus='dunkel']) .frei .datum {
		border-color: #4d6163;
		color: #a8babb;
	}
	:global(:root[data-modus='dunkel']) .zettel {
		background: rgb(255 255 255 / 0.05);
	}
	:global(:root[data-modus='dunkel']) .zettel :global(svg) {
		color: #e0b860;
	}
	:global(:root[data-modus='dunkel']) .umblaettern {
		border-top-color: #3c5254;
	}
	:global(:root[data-modus='dunkel']) .umblaettern button:hover:not(:disabled) {
		background: rgb(95 196 203 / 0.12);
	}
	:global(:root[data-modus='dunkel']) .punkte span {
		background: #3c5254;
	}
	:global(:root[data-modus='dunkel']) .punkte span.an {
		background: #5fc4cb;
	}
	:global(:root[data-modus='dunkel']) .vorgezeichnet svg,
	:global(:root[data-modus='dunkel']) .skizze {
		stroke: #8ea3a4;
	}
</style>
