<script lang="ts">
	import { ruhig } from '#lib/rueckmeldung.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import { flip } from 'svelte/animate';
	import { slide } from 'svelte/transition';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import DruckStil from '#lib/components/DruckStil.svelte';
	import GruppenPunkt from '#lib/components/GruppenPunkt.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import BausteinKarte from '#lib/components/briefe/BausteinKarte.svelte';
	import AnsichtKnopf from '#lib/components/elternansicht/AnsichtKnopf.svelte';
	import BriefBlatt from '#lib/components/briefe/BriefBlatt.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import {
		bausteineHier,
		briefDarfSchreiben,
		briefGruppenErlaubt,
		briefKontext,
		briefPerId,
		briefeDarfAnlegen,
		empfaengerGruppen,
		neuerSchluessel
	} from '#lib/demo/elternbriefeAktionen.svelte.ts';
	import { briefEmpfaengerText } from '#lib/demo/neuigkeitenJetzt.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import {
		BAUSTEIN_ARTEN,
		bausteinPasst,
		VORLAGEN,
		type Baustein,
		type BausteinArt
	} from '#lib/elternbriefe/modell.ts';
	import {
		PLATZHALTER,
		briefWerte,
		offenePlatzhalter,
		type PlatzhalterId
	} from '#lib/elternbriefe/platzhalter.ts';
	import { BRIEF_GRENZEN, briefFehler, luecken } from '#lib/elternbriefe/pruefung.ts';
	import { neuerBaustein } from '#lib/elternbriefe/vorlagen.ts';
	import { postErreichbar, postLaden, serverPost } from '#lib/echt/post.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { leseBrief } from '#lib/post/brief.svelte.ts';
	import {
		briefAlsEntwurf,
		briefFehlende,
		briefSchicken,
		briefStand,
		briefZurueck,
		type Fehlende
	} from '#lib/post/briefe.svelte.ts';
	import { empfaengerVon, type Empfaenger } from '#lib/post/schicken.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { istVerwaltung } from '#lib/verwaltung/rechte.ts';
	import { ZIEH_DAUER, zieher } from '#lib/ziehen.svelte.ts';

	/*
	 * Brief-Editor (Block F1): links die Bausteine zum Aufklappen, rechts das
	 * Blatt, wie es die Familien sehen. Ein Klick ins Blatt öffnet den
	 * passenden Baustein. Alles speichert sofort; „Verschicken“ prüft vorher
	 * Fehler, offene Platzhalter und Lücken. Verschickte Briefe sind fest:
	 * Lesestand, Drucken, Kopieren, Zurückziehen.
	 */
	let { data } = $props();

	const kopf = $derived(briefPerId(data.id));
	/** Verschicktes liegt im echten Konto eingefroren am Server, der Text kommt extra. */
	const amServer = $derived(geraet.echt && !!kopf?.verschickt);
	const gesendet = leseBrief(() => data.id);
	$effect(() => {
		if (amServer) void gesendet.laden();
	});
	const brief = $derived(amServer ? gesendet.wert?.brief : kopf);
	const darf = $derived(!!brief && !brief.verschickt && briefDarfSchreiben(brief));
	const kontext = $derived(
		amServer ? gesendet.wert?.kontext : brief ? briefKontext(brief) : undefined
	);
	/** Noch unterwegs oder nicht erreichbar: beides heißt nicht, dass es den Brief nicht gibt. */
	const unklar = $derived(
		kopf
			? gesendet.fehlt === 'weg'
				? 'nein'
				: gesendet.fehlt === 'netz'
					? 'netz'
					: 'laedt'
			: !geraet.echt
				? 'nein'
				: !postErreichbar()
					? 'netz'
					: serverPost()
						? 'nein'
						: 'laedt'
	);
	const werte = $derived(brief && kontext ? briefWerte(brief, kontext) : {});
	const fehler = $derived(brief ? briefFehler(brief) : {});
	const offene = $derived(brief ? offenePlatzhalter(brief, werte) : []);
	const lueckenListe = $derived(brief ? luecken(brief) : []);

	// ---------- Ansicht am Handy ----------
	let ansicht = $state<'bearbeiten' | 'vorschau'>('bearbeiten');

	// ---------- Bausteine ----------
	let aktiv = $state<string | undefined>(undefined);
	let liste = $state<HTMLElement>();
	const zieh = zieher({
		liste: () => brief?.bausteine ?? [],
		name: 'Baustein',
		griff: (i) => liste?.querySelector<HTMLElement>(`[data-griff-baustein="${i}"]`)
	});

	async function waehlen(k: string) {
		aktiv = k;
		ansicht = 'bearbeiten';
		await tick();
		liste
			?.querySelector(`[data-k="${k}"]`)
			?.scrollIntoView({ block: 'nearest', behavior: ruhig() ? 'auto' : 'smooth' });
	}

	function hinzufuegen(art: BausteinArt) {
		if (!brief || !darf) return;
		const b = neuerBaustein(art, neuerSchluessel(), kontext!.heute);
		// Vor den Gruß, wenn der Brief mit einem endet.
		const ende =
			brief.bausteine.at(-1)?.art === 'gruss' ? brief.bausteine.length - 1 : brief.bausteine.length;
		brief.bausteine.splice(ende, 0, b);
		void waehlen(b.k);
	}
	function entfernen(k: string) {
		if (!brief || !darf) return;
		const i = brief.bausteine.findIndex((x) => x.k === k);
		if (i < 0) return;
		const [weg] = brief.bausteine.splice(i, 1);
		if (aktiv === k) aktiv = undefined;
		const id = brief.id;
		melden(`${BAUSTEIN_ARTEN[weg.art].name} entfernt.`, {
			rueckgaengig: () => {
				const b = briefPerId(id);
				if (b && !b.verschickt) b.bausteine.splice(Math.min(i, b.bausteine.length), 0, weg);
			}
		});
	}
	const plusMenue = $derived(
		bausteineHier()
			.filter((a) => !!brief && bausteinPasst(a, brief.bezug.art))
			.map((a) => ({
				text: BAUSTEIN_ARTEN[a].name,
				icon: BAUSTEIN_ARTEN[a].icon,
				aktion: () => hinzufuegen(a)
			}))
	);

	// ---------- Empfänger ----------
	const erlaubt = $derived(briefGruppenErlaubt());
	const verwaltung = $derived.by(() => {
		const p = demo.personen.find((x) => x.id === demo.ichId);
		return !!p && istVerwaltung(p);
	});
	function gruppeUmschalten(id: string) {
		if (!brief || !darf) return;
		const jetzt = brief.gruppen === 'alle' ? [] : brief.gruppen;
		const neu = jetzt.includes(id) ? jetzt.filter((g) => g !== id) : [...jetzt, id];
		brief.gruppen = demo.gruppen.map((g) => g.id).filter((g) => neu.includes(g));
	}
	let empfaenger = $state.raw<Empfaenger | null>(null);
	/** Als Text, damit nicht jeder Tastendruck im Brief neu nachfragt. */
	const an = $derived(darf && brief ? empfaengerGruppen(brief).join('\n') : '');
	let frage = 0;
	$effect(() => {
		const diese = ++frage;
		empfaenger = null;
		void empfaengerVon(an ? an.split('\n') : []).then((e) => {
			if (diese === frage) empfaenger = e;
		});
	});
	const bekommen = $derived(
		empfaenger
			? `${mehrzahl(empfaenger.familien, 'Familie bekommt', 'Familien bekommen')}`
			: 'Die Familien bekommen'
	);

	// ---------- Selbst eingetragene Werte ----------
	/** Felder zum Eintragen: was offen ist und was schon eingetragen wurde. */
	const eintragen = $derived.by(() => {
		if (!brief) return [] as PlatzhalterId[];
		const schon = Object.keys(brief.werte ?? {}) as PlatzhalterId[];
		return PLATZHALTER.map((p) => p.id).filter(
			(id) => (offene.includes(id) || schon.includes(id)) && id !== 'Pfarre' && id !== 'Heute'
		);
	});
	function wertSetzen(id: PlatzhalterId, wert: string) {
		if (!brief || !darf) return;
		brief.werte = { ...(brief.werte ?? {}), [id]: wert };
		if (!wert.trim()) {
			const rest = { ...brief.werte };
			delete rest[id];
			brief.werte = rest;
		}
	}
	const BEISPIEL: Partial<Record<PlatzhalterId, string>> = {
		Lagertelefon: 'Nummer, unter der ihr im Lager erreichbar seid'
	};

	// ---------- Verschicken, Drucken, Zurückziehen ----------
	let verschickenOffen = $state(false);
	let zurueckOffen = $state(false);
	const fehlerListe = $derived(Object.values(fehler));
	let laeuft = $state(false);
	async function verschicken() {
		if (!brief || laeuft) return;
		const titel = briefTitelText();
		const zahl = empfaenger?.familien;
		laeuft = true;
		const ok = await briefSchicken(brief.id);
		laeuft = false;
		if (!ok) return;
		aktiv = undefined;
		melden(
			zahl === undefined
				? `„${titel}“ ist verschickt.`
				: `„${titel}“ ist bei ${mehrzahl(zahl, 'Familie', 'Familien')}.`
		);
	}
	function briefTitelText() {
		if (!brief) return '';
		return brief.titel.replace(/\{([^}]+)\}/g, (m, id) => werte[id as PlatzhalterId] ?? m);
	}
	async function drucken() {
		await tick();
		window.print();
	}
	async function kopieren() {
		if (!brief) return;
		const id = await briefAlsEntwurf(brief);
		if (id) void goto(resolve('/leitung/elternbriefe/[id]', { id }));
	}
	async function zurueckziehen() {
		if (!brief) return;
		const titel = briefTitelText();
		if (await briefZurueck(brief.id)) {
			melden(`„${titel}“ wurde zurückgezogen. Er steht jetzt im Archiv der Elternbriefe.`);
			void goto(resolve('/leitung/elternbriefe'));
		}
	}
	const lesestand = $derived(kopf?.verschickt ? briefStand(kopf) : undefined);
	let fehlende = $state.raw<{ offen: Fehlende; ohneKonto: Fehlende } | null>(null);
	async function fehlendeZeigen() {
		fehlende = fehlende || !kopf ? null : await briefFehlende(kopf);
	}
	const zeit = new Intl.DateTimeFormat('de-AT', {
		day: 'numeric',
		month: 'long',
		hour: '2-digit',
		minute: '2-digit'
	});
</script>

<svelte:head><title>{briefTitelText() || 'Elternbrief'} · Jungschar-Hub</title></svelte:head>

<RueckLink
	href={resolve('/leitung/elternbriefe')}
	text="Elternbriefe"
	bezeichnung="Zurück zu: Elternbriefe"
/>

{#if (!brief || !kontext) && unklar === 'laedt'}
	<Ladegeruest karten={2} />
{:else if (!brief || !kontext) && unklar === 'netz'}
	<Leer
		titel="Der Brief ist gerade nicht erreichbar"
		text="Prüfe die Verbindung und versuche es noch einmal."
	>
		{#snippet aktion()}
			<Knopf onclick={() => void (kopf ? gesendet.laden() : postLaden())}
				>Noch einmal versuchen</Knopf
			>
		{/snippet}
	</Leer>
{:else if !brief || !kontext}
	<Leer
		bild="wegweiser"
		titel="Diesen Brief gibt es nicht mehr"
		text="Vielleicht wurde der Entwurf gelöscht oder der Brief zurückgezogen. Zurückgezogene stehen in der Liste unter „Zurückgezogen“."
	/>
{:else}
	<header class="kopf">
		<div class="kopf-text">
			<p class="ueber">
				<Icon name={VORLAGEN[brief.vorlage].icon} groesse={16} />
				{VORLAGEN[brief.vorlage].name}
				{#if kontext.aktion}· {kontext.aktion.titel}{:else if kontext.elternabend}· {kontext
						.elternabend.titel}{/if}
			</p>
			<h1 class="betreff">{briefTitelText() || 'Ohne Betreff'}</h1>
			<p class="stand">
				{#if brief.verschickt}
					<span class="marke verschickt"><Icon name="send" groesse={14} /> Verschickt</span>
					am {zeit.format(new Date(brief.verschickt.zeit))} von {brief.verschickt.von},
					{briefEmpfaengerText(brief)}
				{:else}
					<span class="marke entwurf"><Icon name="pen-line" groesse={14} /> Entwurf</span>
					{darf ? 'Wird beim Tippen gespeichert.' : `von ${brief.von}, nur ansehen`}
				{/if}
			</p>
		</div>
		<div class="kopf-aktionen" class:unten={darf}>
			<Knopf variante="neben" onclick={drucken}><Icon name="printer" groesse={18} /> Drucken</Knopf>
			{#if darf}
				<Knopf variante="haupt" disabled={laeuft} onclick={() => (verschickenOffen = true)}
					><Icon name="send" groesse={18} /> Verschicken</Knopf
				>
			{:else if brief.verschickt}
				{#if amServer && kopf}<AnsichtKnopf
						ziel={resolve('/neuigkeiten/brief/[id]', { id: kopf.id })}
						nur={empfaengerGruppen(kopf)}
					/>{/if}
				<MehrMenue
					bezeichnung="Brief"
					eintraege={[
						...(briefeDarfAnlegen()
							? [
									{
										text: 'Als neuen Entwurf kopieren',
										icon: 'copy' as const,
										aktion: () => void kopieren()
									}
								]
							: []),
						...(briefDarfSchreiben(brief)
							? [
									{
										text: 'Zurückziehen',
										icon: 'history' as const,
										gefahr: true,
										aktion: () => (zurueckOffen = true)
									}
								]
							: [])
					]}
				/>
			{/if}
		</div>
	</header>

	<div class="handy-umschalter">
		<Umschalter
			bezeichnung="Ansicht"
			bind:wert={ansicht}
			optionen={[
				{ id: 'bearbeiten', label: darf ? 'Bearbeiten' : 'Überblick' },
				{ id: 'vorschau', label: 'Vorschau' }
			]}
		/>
	</div>

	<div class="arbeit" data-ansicht={ansicht}>
		<div class="spalte-links">
			{#if darf}
				<section class="block" aria-labelledby="betreff-titel">
					<h2 id="betreff-titel" class="block-titel">Betreff</h2>
					<input
						id="betreff"
						class="eingabe"
						class:ungueltig={!!fehler.titel}
						bind:value={brief.titel}
						maxlength={BRIEF_GRENZEN.titelMax + 20}
						aria-labelledby="betreff-titel"
						aria-invalid={!!fehler.titel}
						aria-describedby="betreff-hilfe"
					/>
					<p class="hilfe" id="betreff-hilfe" class:warnung={!!fehler.titel}>
						{fehler.titel ?? 'Platzhalter wie {Aktion} füllen sich von selbst.'}
					</p>
				</section>

				<section class="block" aria-labelledby="empf-titel">
					<h2 id="empf-titel" class="block-titel">An die Eltern der</h2>
					{#if brief.bezug.art === 'elternabend'}
						<p class="fest">
							{briefEmpfaengerText(brief).replace(/^an (die )?/, '')}, wie beim
							<a href={resolve('/leitung/elternabend/[id]', { id: brief.bezug.id })}>Elternabend</a
							>.
						</p>
					{:else}
						<div class="chips">
							{#if verwaltung}
								<button
									type="button"
									class="chip"
									aria-pressed={brief.gruppen === 'alle'}
									onclick={() => brief && (brief.gruppen = brief.gruppen === 'alle' ? [] : 'alle')}
									><Icon name="users" groesse={16} /> Alle Gruppen</button
								>
							{/if}
							{#each demo.gruppen.filter((g) => erlaubt.includes(g.id)) as g (g.id)}
								<button
									type="button"
									class="chip"
									aria-pressed={brief.gruppen !== 'alle' && brief.gruppen.includes(g.id)}
									onclick={() => gruppeUmschalten(g.id)}
									><GruppenPunkt gruppe={g.id} groesse={8} /> {g.name}</button
								>
							{/each}
						</div>
					{/if}
					<p class="hilfe" class:warnung={!!fehler.gruppen}>
						{fehler.gruppen ?? `${bekommen} den Brief in der App.`}
					</p>
					{#if empfaenger?.ohneKonto}
						<p class="hilfe">
							{mehrzahl(empfaenger.ohneKonto, 'Kind hat', 'Kinder haben')} noch kein Elternkonto. Diesen
							Familien bitte auf Papier mitgeben.
						</p>
					{/if}
				</section>

				{#if eintragen.length}
					<section class="block" aria-labelledby="werte-titel" transition:slide={{ duration: 180 }}>
						<h2 id="werte-titel" class="block-titel">Selbst eintragen</h2>
						<div class="werte">
							{#each eintragen as id (id)}
								{@const p = PLATZHALTER.find((x) => x.id === id)!}
								<label class="wert">
									<span class="wert-name"
										>{p.name}
										{#if offene.includes(id)}<span class="offen-marke">offen</span>{/if}</span
									>
									<input
										value={brief.werte?.[id] ?? ''}
										placeholder={BEISPIEL[id] ?? p.beispiel}
										maxlength="80"
										oninput={(e) => wertSetzen(id, e.currentTarget.value)}
									/>
								</label>
							{/each}
						</div>
						<p class="hilfe">
							Gilt nur für diesen Brief. Leer lassen übernimmt den Wert aus der Aktion.
						</p>
					</section>
				{/if}

				<section class="block" aria-labelledby="bau-titel">
					<div class="block-kopf">
						<h2 id="bau-titel" class="block-titel">Bausteine</h2>
						<MehrMenue
							bezeichnung="Baustein hinzufügen"
							text="Baustein"
							icon="plus"
							eintraege={plusMenue}
						/>
					</div>
					{#if fehler.bausteine}<p class="hilfe warnung">{fehler.bausteine}</p>{/if}
					<p class="unsichtbar" aria-live="polite">{zieh.ansage}</p>
					<ol class="bausteine" bind:this={liste}>
						{#each brief.bausteine as b, i (b.k)}
							<li
								data-k={b.k}
								class:zieht={zieh.gezogen === i}
								style:transform={zieh.gezogen === i && zieh.zugY
									? `translateY(${zieh.zugY}px)`
									: undefined}
								animate:flip={{ duration: zieh.dauer(i) }}
								in:slide={{ duration: ZIEH_DAUER }}
							>
								<BausteinKarte
									baustein={b as Baustein}
									index={i}
									anzahl={brief.bausteine.length}
									{zieh}
									offen={aktiv === b.k}
									{werte}
									{kontext}
									fehler={fehler[`baustein:${b.k}`]}
									ontoggle={() => (aktiv = aktiv === b.k ? undefined : b.k)}
									onentfernen={() => entfernen(b.k)}
								/>
							</li>
						{/each}
					</ol>
				</section>
			{:else if lesestand}
				{@const gesamt = lesestand.gesamt}
				{@const offen = gesamt - lesestand.gelesen}
				<section class="block lese" aria-labelledby="lese-titel">
					<h2 id="lese-titel" class="block-titel">Gelesen</h2>
					<p class="lese-zahl">
						<b>{lesestand.gelesen}</b> von {gesamt}
						{gesamt === 1 ? 'Familie' : 'Familien'}
					</p>
					<div class="balken" aria-hidden="true">
						<span style:width="{gesamt ? (lesestand.gelesen / gesamt) * 100 : 0}%"></span>
					</div>
					{#if offen || lesestand.ohneKonto}
						<button
							type="button"
							class="aufklappen"
							aria-expanded={!!fehlende}
							onclick={() => void fehlendeZeigen()}
						>
							<Icon name={fehlende ? 'chevron-up' : 'chevron-down'} groesse={16} />
							{[
								offen ? `${offen} noch nicht gelesen` : '',
								lesestand.ohneKonto ? `${lesestand.ohneKonto} ohne Elternkonto` : ''
							]
								.filter(Boolean)
								.join(' · ')}
						</button>
						{#if fehlende?.offen.length}
							<ul class="familien" transition:slide={{ duration: 160 }}>
								{#each fehlende.offen as k (k.id)}<li>{k.name}</li>{/each}
							</ul>
						{/if}
						{#if fehlende?.ohneKonto.length}
							<p class="hilfe">Ohne Elternkonto, bitte auf Papier mitgeben:</p>
							<ul class="familien">
								{#each fehlende.ohneKonto as k (k.id)}<li>{k.name}</li>{/each}
							</ul>
						{/if}
					{:else if gesamt}
						<p class="hilfe gut"><Icon name="circle-check" groesse={16} /> Alle haben gelesen.</p>
					{/if}
					<p class="hilfe">
						Wer den Brief auf Papier braucht, bekommt ihn ausgedruckt. Über „Drucken“ entsteht ein
						A4-Blatt mit Abschnitt zum Abtrennen.
					</p>
				</section>
			{:else}
				<p class="hilfe block">
					Diesen Entwurf bearbeitet {brief.von}. Ihr könnt ihn ansehen und als eigenen Entwurf
					kopieren.
				</p>
			{/if}
		</div>

		<div class="spalte-rechts">
			<div class="vorschau-rahmen">
				<p class="vorschau-titel">
					<Icon name="mail-open" groesse={16} />
					{darf ? 'Vorschau, ein Klick öffnet den Baustein' : 'So sehen es die Familien'}
				</p>
				<BriefBlatt
					{brief}
					{kontext}
					modus={darf ? 'vorschau' : 'druck'}
					{aktiv}
					onwahl={darf ? waehlen : undefined}
				/>
			</div>
		</div>
	</div>

	<DruckStil />
	<div class="druck druck-blatt">
		<BriefBlatt {brief} {kontext} modus="druck" />
	</div>

	{#if darf}
		<Bestaetigung
			bind:offen={verschickenOffen}
			groesse="mittel"
			icon="send"
			titel="Brief verschicken?"
			erklaerung="{bekommen} ihn {briefEmpfaengerText(brief)} in der App{geraet.echt
				? '.'
				: ' und eine Nachricht.'}"
			bestaetigenText={fehlerListe.length ? 'Erst ausbessern' : 'Jetzt verschicken'}
			rueckmeldung={fehlerListe.length ? undefined : 'senden'}
			pruefen={() => fehlerListe.length === 0}
			onbestaetigen={() => void verschicken()}
		>
			{#if fehlerListe.length}
				<div class="pruef fehlerhaft">
					<p class="pruef-titel"><Icon name="circle-x" groesse={18} /> Das muss noch passen</p>
					<ul>
						{#each Object.entries(fehler) as [k, text] (k)}
							{@const bk = k.startsWith('baustein:') ? k.slice(9) : ''}
							{@const art = brief.bausteine.find((x) => x.k === bk)?.art}
							<li>
								{#if art}<b>{BAUSTEIN_ARTEN[art].name}:</b>{/if}
								{text}
								{#if bk}
									<button
										type="button"
										class="hin"
										onclick={() => {
											verschickenOffen = false;
											void waehlen(bk);
										}}>Ansehen</button
									>
								{/if}
							</li>
						{/each}
					</ul>
				</div>
			{/if}
			{#if offene.length}
				<div class="pruef">
					<p class="pruef-titel"><Icon name="triangle-alert" groesse={18} /> Noch ohne Wert</p>
					<p>
						{offene.map((id) => PLATZHALTER.find((p) => p.id === id)?.name).join(', ')}. Im Brief
						steht dort eine leere Linie.
					</p>
				</div>
			{/if}
			{#if lueckenListe.length}
				<div class="pruef">
					<p class="pruef-titel"><Icon name="triangle-alert" groesse={18} /> Lücken mit „…“</p>
					<p>
						In {lueckenListe.length === 1 ? 'einem Baustein' : `${lueckenListe.length} Bausteinen`}
						steht noch „…“. Absicht oder noch zu füllen?
					</p>
				</div>
			{/if}
			{#if !fehlerListe.length && !offene.length && !lueckenListe.length}
				<p class="pruef gut"><Icon name="circle-check" groesse={18} /> Alles ausgefüllt.</p>
			{/if}
			<p class="nachher">
				Nach dem Verschicken ist der Brief fest. Ändern geht dann nur über Zurückziehen und eine
				Kopie.
			</p>
		</Bestaetigung>
	{/if}

	<Bestaetigung
		bind:offen={zurueckOffen}
		groesse="klein"
		icon="history"
		gefaehrlich
		titel="Brief zurückziehen?"
		bestaetigenText="Zurückziehen"
		onbestaetigen={() => void zurueckziehen()}
	>
		<p>
			Familien sehen ihn danach nicht mehr. Er bleibt im Archiv der Elternbriefe und lässt sich als
			neuer Entwurf übernehmen.
		</p>
	</Bestaetigung>
{/if}

<style>
	.kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: var(--abstand-3) var(--abstand-4);
		margin: var(--abstand-2) 0 var(--abstand-4);
	}
	.kopf-text {
		flex: 1 1 420px;
		min-width: 0;
	}
	.ueber {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0 0 4px;
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--text-leise);
	}
	.betreff {
		margin: 0;
		color: var(--text);
		font-family: var(--schrift-anzeige);
		font-size: clamp(1.6rem, 3vw, 2.2rem);
		font-weight: 400;
		line-height: 1.2;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}
	.eingabe {
		box-sizing: border-box;
		width: 100%;
		min-height: 42px;
		padding: 0 12px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-klein, 8px);
		background: var(--hintergrund, var(--flaeche));
		color: var(--text);
		font: inherit;
	}
	.eingabe:focus {
		border-color: var(--akzent);
		outline: 2px solid color-mix(in srgb, var(--akzent) 30%, transparent);
	}
	.eingabe.ungueltig {
		border-color: var(--warnung);
	}
	.stand {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
		margin: 6px 0 0;
		font-size: 0.85rem;
		color: var(--text-leise);
	}
	.marke {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 1px 8px 1px 6px;
		border-radius: var(--radius-pille);
		font-size: 0.78rem;
		font-weight: 700;
	}
	.marke.entwurf {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.marke.verschickt {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.kopf-aktionen {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}

	/*
	 * Handy: Ein Brief ist lang. Drucken und Verschicken bleiben darum über der
	 * unteren Navigation stehen. `--leiste-unten` hält Meldungen und das
	 * Seitenende davon frei (Meldungen, Fusszeile).
	 */
	@media (max-width: 959.98px) {
		.kopf-aktionen.unten {
			position: fixed;
			/* Höhe der unteren Navigation, wie `--fuss-unten` in AppRahmen (gilt nur in der Fußzeile). */
			inset: auto 0 calc(60px + env(safe-area-inset-bottom, 0px));
			z-index: 5;
			padding: var(--abstand-2) var(--abstand-4);
			border-top: 1px solid var(--farbe-linie);
			background: var(--flaeche);
		}
		.kopf-aktionen.unten :global(.knopf) {
			flex: 1 1 0;
			padding-inline: var(--abstand-2);
		}
		:global(html:has(.kopf-aktionen.unten)) {
			--leiste-unten: 64px;
			scroll-padding-bottom: 140px;
		}
	}
	@media print {
		.kopf-aktionen {
			display: none;
		}
	}

	.handy-umschalter {
		display: none;
		margin-bottom: var(--abstand-3);
	}
	.arbeit {
		display: grid;
		grid-template-columns: minmax(340px, 440px) minmax(0, 1fr);
		gap: var(--abstand-5);
		align-items: start;
	}
	.spalte-links {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		min-width: 0;
	}
	.spalte-rechts {
		position: sticky;
		top: var(--abstand-4);
		min-width: 0;
		max-height: calc(100dvh - 2 * var(--abstand-4));
		overflow: auto;
		border-radius: var(--radius-gross);
	}
	.vorschau-rahmen {
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-5);
		border-radius: var(--radius-gross);
		background: color-mix(in srgb, var(--flaeche-zart) 85%, transparent);
	}
	.vorschau-titel {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0 0 var(--abstand-3);
		font-size: 0.8rem;
		color: var(--text-leise);
	}

	.block {
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	.block-kopf {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-bottom: 8px;
	}
	.block-titel {
		margin: 0 0 10px;
		font-size: 0.78rem;
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.block-kopf .block-titel {
		margin: 0;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 36px;
		padding: 0 13px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
	}
	.chip:hover {
		border-color: var(--akzent);
	}
	.chip[aria-pressed='true'] {
		border-color: var(--akzent);
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.hilfe {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 10px 0 0;
		font-size: 0.8rem;
		color: var(--text-leise);
	}
	.hilfe.warnung {
		color: var(--warnung);
		font-weight: 700;
	}
	.hilfe.gut {
		color: var(--erfolg);
		font-weight: 700;
	}
	.werte {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.wert-name {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-bottom: 4px;
		font-size: 0.85rem;
		font-weight: 700;
	}
	.offen-marke {
		padding: 0 6px;
		border-radius: var(--radius-pille);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.wert input {
		box-sizing: border-box;
		width: 100%;
		min-height: 42px;
		padding: 0 12px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-klein, 8px);
		background: var(--hintergrund, var(--flaeche));
		color: var(--text);
		font: inherit;
	}
	.wert input:focus {
		border-color: var(--akzent);
		outline: 2px solid color-mix(in srgb, var(--akzent) 30%, transparent);
	}
	.bausteine {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.bausteine li {
		position: relative;
	}
	.bausteine li.zieht {
		z-index: 2;
		box-shadow: var(--schatten-schwebend);
		border-radius: var(--radius-mittel);
	}

	.lese-zahl {
		margin: 0 0 8px;
		font-size: 1rem;
	}
	.lese-zahl b {
		font-size: 1.6rem;
		font-family: var(--schrift-anzeige);
	}
	.balken {
		height: 8px;
		overflow: hidden;
		border-radius: 99px;
		background: var(--flaeche-zart);
	}
	.balken span {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--erfolg);
	}
	.aufklappen {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		margin-top: 12px;
		padding: 6px 0;
		border: 0;
		background: none;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.familien {
		margin: 4px 0 0;
		padding: 0 0 0 22px;
		font-size: 0.9rem;
	}

	.pruef {
		margin: 0 0 12px;
		padding: 12px 14px;
		border-radius: var(--radius-mittel);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: 0.9rem;
	}
	.pruef p {
		margin: 0;
	}
	.pruef.fehlerhaft {
		background: var(--warnung-flaeche);
		color: var(--warnung-dunkel, var(--warnung));
	}
	.pruef.gut {
		display: flex;
		align-items: center;
		gap: 8px;
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
		font-weight: 700;
	}
	.pruef-titel {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-bottom: 4px !important;
		font-weight: 700;
	}
	.pruef ul {
		margin: 4px 0 0;
		padding-left: 22px;
	}
	.hin {
		margin-left: 4px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-weight: 700;
		text-decoration: underline;
		cursor: pointer;
	}
	.nachher {
		margin: 4px 0 0;
		font-size: 0.85rem;
		color: var(--text-leise);
	}
	.druck-blatt {
		display: none;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	@media (max-width: 1000px) {
		.handy-umschalter {
			display: block;
		}
		.arbeit {
			grid-template-columns: minmax(0, 1fr);
		}
		.arbeit[data-ansicht='bearbeiten'] .spalte-rechts,
		.arbeit[data-ansicht='vorschau'] .spalte-links {
			display: none;
		}
		.spalte-rechts {
			position: static;
			max-height: none;
			overflow: visible;
		}
		.vorschau-rahmen {
			padding: var(--abstand-2);
		}
	}
	@media print {
		.druck-blatt {
			display: block !important;
		}
	}
	.fest {
		margin: 0;
		font-weight: 700;
	}
	.fest a {
		color: var(--akzent);
	}
</style>
