<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { flip } from 'svelte/animate';
	import { slide } from 'svelte/transition';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import AbendDialog from '#lib/components/elternabend/AbendDialog.svelte';
	import PunktDialog from '#lib/components/elternabend/PunktDialog.svelte';
	import ZusagenRing from '#lib/components/elternabend/ZusagenRing.svelte';
	import {
		abendAendern,
		abendBriefe,
		abendDarfSchreiben,
		abendEingeladen,
		abendEinladung,
		abendLoeschbar,
		abendLoeschen,
		abendPerId,
		abendSchluessel,
		abendSichtbar,
		abendWiederherstellen,
		abendZurueckholen,
		einladungAnlegen,
		protokollAnlegen
	} from '#lib/demo/elternabendAktionen.svelte.ts';
	import { briefPerId } from '#lib/demo/elternbriefeAktionen.svelte.ts';
	import { briefEmpfaengerText } from '#lib/demo/neuigkeitenJetzt.svelte.ts';
	import { demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import {
		ABEND_GRENZEN,
		abendVorbei,
		abendWann,
		dauerText,
		notizenVon,
		zeitleiste,
		zusagenStand,
		type AbendPunkt,
		type Elternabend
	} from '#lib/elternbriefe/elternabend.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { rueckmeldungen } from '#lib/post/abend.svelte.ts';
	import { postBekannt, postLaden } from '#lib/echt/post.svelte.ts';
	import { briefStand, verschickteAufraeumen } from '#lib/post/briefe.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { ZIEH_DAUER, zieher } from '#lib/ziehen.svelte.ts';

	/*
	 * Planung eines Elternabends (Block F2): links die Tagesordnung mit
	 * Zeitleiste und Notizen je Punkt (für während des Abends), rechts
	 * Einladung, Rückmeldungen der Familien und das Protokoll als Brief.
	 * Alles speichert sofort, Entfernen und Ändern mit Rückgängig.
	 */
	let { data } = $props();

	const abend = $derived(abendPerId(data.id));
	const sichtbar = $derived(abend && abendSichtbar(abend) ? abend : undefined);
	const darf = $derived(!!sichtbar && abendDarfSchreiben(sichtbar));
	const heute = $derived(tagSchluessel(demoJetzt()));
	const vorbei = $derived(!!sichtbar && abendVorbei(sichtbar, heute));
	const zeit = $derived(sichtbar ? zeitleiste(sichtbar) : undefined);
	const zeitVon = $derived(new Map(zeit?.zeilen.map((z) => [z.k, z]) ?? []));

	const einladung = $derived(sichtbar ? abendEinladung(sichtbar.id) : undefined);
	const eingeladen = $derived(!!sichtbar && abendEingeladen(sichtbar.id));
	const lesestand = $derived(einladung?.verschickt ? briefStand(einladung) : undefined);
	const antworten = rueckmeldungen(() => data.id);
	const familien = $derived(antworten.liste);
	$effect(() => {
		// Namen und Antworten gibt es erst, wenn die Einladung draußen ist.
		if (eingeladen) void antworten.laden();
	});
	// Kommt die Post erst später an, stimmt danach auch der Termin im Kalender wieder.
	$effect(verschickteAufraeumen);
	const stand = $derived(
		zusagenStand(
			familien.map((k) => k.id),
			Object.fromEntries(
				familien.flatMap((k) => (k.antwort ? [[k.id, { antwort: k.antwort }]] : []))
			)
		)
	);
	const protokoll = $derived(
		sichtbar?.protokollBriefId ? briefPerId(sichtbar.protokollBriefId) : undefined
	);
	const mitNotizen = $derived(!!sichtbar && sichtbar.notizen.some((n) => n.text.trim()));

	const kurz = new Intl.DateTimeFormat('de-AT', { day: 'numeric', month: 'short' });
	const kopie = (a: Elternabend) => JSON.parse(JSON.stringify(a)) as Elternabend;
	const zumBrief = (id: string) => goto(resolve('/leitung/elternbriefe/[id]', { id }));

	// ---------- Tagesordnung ----------
	let liste = $state<HTMLOListElement>();
	const zieh = zieher({
		liste: () => sichtbar?.tagesordnung ?? [],
		name: 'Punkt',
		griff: (i) => liste?.querySelector<HTMLElement>(`[data-griff-punkt="${i}"]`)
	});

	let punktOffen = $state(false);
	let punktAlt = $state<AbendPunkt | undefined>();
	function punktNeu() {
		punktAlt = undefined;
		punktOffen = true;
	}
	function punktBearbeiten(p: AbendPunkt) {
		punktAlt = p;
		punktOffen = true;
	}
	function punktSpeichern(p: Omit<AbendPunkt, 'k'>) {
		if (!sichtbar) return;
		const vorher = kopie(sichtbar);
		const altK = punktAlt?.k;
		const ok = abendAendern(sichtbar.id, (a) => {
			const da = altK ? a.tagesordnung.find((x) => x.k === altK) : undefined;
			if (da) {
				da.titel = p.titel;
				if (p.dauer) da.dauer = p.dauer;
				else delete da.dauer;
				if (p.wer) da.wer = p.wer;
				else delete da.wer;
			} else a.tagesordnung.push({ ...p, k: abendSchluessel() });
		});
		if (!ok) {
			melden('Das war nicht möglich.');
			return;
		}
		melden(altK ? 'Punkt geändert.' : 'Punkt hinzugefügt.', {
			rueckgaengig: () => void abendWiederherstellen(vorher)
		});
	}
	function punktEntfernen(p: AbendPunkt) {
		if (!sichtbar) return;
		const vorher = kopie(sichtbar);
		const ok = abendAendern(sichtbar.id, (a) => {
			a.tagesordnung = a.tagesordnung.filter((x) => x.k !== p.k);
			a.notizen = a.notizen.filter((n) => n.punktK !== p.k);
		});
		if (ok)
			melden(`„${p.titel}“ entfernt.`, { rueckgaengig: () => void abendWiederherstellen(vorher) });
	}
	function punktMenue(p: AbendPunkt, i: number, anzahl: number) {
		return [
			{ text: 'Bearbeiten', icon: 'pencil' as const, aktion: () => punktBearbeiten(p) },
			...(i > 0
				? [{ text: 'Nach oben', icon: 'arrow-up' as const, aktion: () => zieh.schieben(i, -1) }]
				: []),
			...(i < anzahl - 1
				? [{ text: 'Nach unten', icon: 'arrow-down' as const, aktion: () => zieh.schieben(i, 1) }]
				: []),
			{ text: 'Entfernen', icon: 'trash' as const, gefahr: true, aktion: () => punktEntfernen(p) }
		];
	}

	// ---------- Notizen ----------
	let notizenOffen = $state<Record<string, boolean>>({});
	let entwurf = $state<Record<string, string>>({});
	function notizHinzufuegen(punktK: string) {
		const text = (entwurf[punktK] ?? '').trim();
		if (!sichtbar || !text || text.length > ABEND_GRENZEN.notizMax) return;
		const ok = abendAendern(sichtbar.id, (a) => {
			a.notizen.push({ k: abendSchluessel(), punktK, text });
		});
		if (ok) entwurf[punktK] = '';
	}
	function notizEntfernen(k: string) {
		if (!sichtbar) return;
		const vorher = kopie(sichtbar);
		if (abendAendern(sichtbar.id, (a) => (a.notizen = a.notizen.filter((n) => n.k !== k))))
			melden('Notiz entfernt.', { rueckgaengig: () => void abendWiederherstellen(vorher) });
	}
	function notizTaste(e: KeyboardEvent, punktK: string) {
		if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
			e.preventDefault();
			notizHinzufuegen(punktK);
		}
	}

	// ---------- Rückmeldungen ----------
	let familienOffen = $state(false);
	const ANTWORT = {
		ja: { text: 'Kommt', icon: 'circle-check' },
		nein: { text: 'Kommt nicht', icon: 'circle-x' }
	} as const;
	// ---------- Einladung, Protokoll, Bearbeiten, Löschen ----------
	function einladen() {
		if (!sichtbar) return;
		const id = einladungAnlegen(sichtbar.id);
		if (id) void zumBrief(id);
		else melden('Das war nicht möglich.');
	}
	function protokollOeffnen() {
		if (!sichtbar) return;
		const id = protokollAnlegen(sichtbar.id);
		if (id) void zumBrief(id);
		else melden('Das war nicht möglich.');
	}

	let bearbeitenOffen = $state(false);
	let loeschenOffen = $state(false);
	const loeschbar = $derived(!!sichtbar && abendLoeschbar(sichtbar));
	async function loeschen() {
		if (!sichtbar) return;
		const titel = sichtbar.titel;
		const stand = abendLoeschen(sichtbar.id);
		if (!stand) {
			melden('Das war nicht möglich.');
			return;
		}
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- Pfad kommt aus resolve(), nur die Abfrage hängt dran
		await goto(`${resolve('/leitung/elternbriefe')}?ansicht=elternabende`);
		melden(`„${titel}“ gelöscht.`, { rueckgaengig: () => void abendZurueckholen(stand) });
	}
</script>

<svelte:head><title>{sichtbar?.titel ?? 'Elternabend'} · Jungschar-Hub</title></svelte:head>

<RueckLink
	href="{resolve('/leitung/elternbriefe')}?ansicht=elternabende"
	text="Elternabende"
	bezeichnung="Zurück zu: Elternabende"
/>

{#if !sichtbar || !zeit}
	<Leer
		bild="wegweiser"
		titel="Diesen Elternabend gibt es nicht"
		text="Vielleicht wurde er gelöscht, oder er gehört zu einer anderen Gruppe."
	/>
{:else}
	<header class="kopf">
		<div class="kopf-text">
			<p class="ueber"><Icon name="users" groesse={16} /> Elternabend</p>
			<h1 class="titel">{sichtbar.titel}</h1>
			<ul class="eckdaten">
				<li><Icon name="calendar-days" groesse={16} />{abendWann(sichtbar)}</li>
				<li><Icon name="map-pin" groesse={16} />{sichtbar.ort}</li>
				<li>
					<Icon name="users-round" groesse={16} />{sichtbar.gruppen === 'alle'
						? 'Eltern aller Gruppen'
						: `Eltern der ${briefEmpfaengerText(sichtbar).replace(/^an (die )?/, '')}`}
				</li>
			</ul>
		</div>
		{#if darf}
			<div class="kopf-aktionen">
				<Knopf variante="neben" onclick={() => (bearbeitenOffen = true)}
					><Icon name="pencil" groesse={18} /> Bearbeiten</Knopf
				>
				{#if loeschbar}
					<MehrMenue
						bezeichnung="Elternabend"
						eintraege={[
							{
								text: 'Elternabend löschen',
								icon: 'trash',
								gefahr: true,
								aktion: () => (loeschenOffen = true)
							}
						]}
					/>
				{/if}
			</div>
		{/if}
	</header>

	{#if !darf}
		<p class="hinweis">
			<Icon name="circle-info" groesse={16} /> Ihr seht die Planung. Ändern dürfen Leitungen der eingeladenen
			Gruppen mit dem Werkzeug „Planen“.
		</p>
	{/if}

	<div class="arbeit">
		<section class="block tagesordnung" aria-labelledby="to-titel">
			<div class="block-kopf">
				<h2 id="to-titel" class="block-titel">Tagesordnung</h2>
				{#if darf}
					<Knopf variante="neben" onclick={punktNeu}><Icon name="plus" groesse={16} /> Punkt</Knopf>
				{/if}
			</div>
			<p class="zeit-summe" class:ueberzogen={zeit.ueberzogen}>
				<Icon name={zeit.ueberzogen ? 'triangle-alert' : 'clock'} groesse={16} />
				{#if zeit.minuten}
					{sichtbar.beginn}–{zeit.ende}&nbsp;Uhr, {dauerText(zeit.minuten)}
					{#if zeit.ueberzogen}
						· länger als geplant (bis {sichtbar.ende} Uhr)
					{/if}
				{:else}
					Noch keine Zeiten eingetragen.
				{/if}
			</p>

			{#if sichtbar.tagesordnung.length}
				<p class="unsichtbar" aria-live="polite">{zieh.ansage}</p>
				<ol class="punkte" bind:this={liste}>
					{#each sichtbar.tagesordnung as p, i (p.k)}
						{@const z = zeitVon.get(p.k)}
						{@const notizen = notizenVon(sichtbar, p.k)}
						{@const offen = notizenOffen[p.k] ?? (vorbei && notizen.length > 0)}
						<li
							class:zieht={zieh.gezogen === i}
							style:transform={zieh.gezogen === i && zieh.zugY
								? `translateY(${zieh.zugY}px)`
								: undefined}
							animate:flip={{ duration: zieh.dauer(i) }}
						>
							<div class="punkt">
								{#if darf}
									<button
										type="button"
										class="griff"
										aria-label="{p.titel} verschieben, Stelle {i + 1} von {sichtbar.tagesordnung
											.length}"
										aria-describedby="griff-hilfe"
										data-griff-punkt={i}
										onpointerdown={(e) => zieh.runter(e, i)}
										onkeydown={(e) => zieh.taste(e, i)}
										><Icon name="grip-vertical" groesse={18} /></button
									>
								{/if}
								<span class="uhr">{z?.von}</span>
								<div class="punkt-text">
									<span class="punkt-titel">{p.titel}</span>
									<span class="punkt-meta">
										{[p.dauer ? `${p.dauer} Min.` : 'ohne feste Dauer', p.wer?.trim()]
											.filter(Boolean)
											.join(' · ')}
									</span>
								</div>
								<button
									type="button"
									class="notiz-knopf"
									aria-expanded={offen}
									onclick={() => (notizenOffen[p.k] = !offen)}
									><Icon name="notebook-pen" groesse={16} /><span class="unsichtbar"
										>Notizen zu {p.titel}</span
									>{#if notizen.length}<span class="anzahl">{notizen.length}</span>{/if}</button
								>
								{#if darf}
									<MehrMenue
										bezeichnung={p.titel}
										eintraege={punktMenue(p, i, sichtbar.tagesordnung.length)}
									/>
								{/if}
							</div>
							{#if offen}
								<div class="notizen" transition:slide={{ duration: ZIEH_DAUER }}>
									{#if notizen.length}
										<ul class="notiz-liste">
											{#each notizen as n (n.k)}
												<li>
													<span class="notiz-text">{n.text}</span>
													{#if darf}
														<button
															type="button"
															class="notiz-weg"
															aria-label="Notiz entfernen"
															onclick={() => notizEntfernen(n.k)}
															><Icon name="trash" groesse={16} /></button
														>
													{/if}
												</li>
											{/each}
										</ul>
									{:else if !darf}
										<p class="leise">Keine Notizen.</p>
									{/if}
									{#if darf}
										<div class="notiz-neu">
											<label class="unsichtbar" for="notiz-{p.k}">Notiz zu {p.titel}</label>
											<textarea
												id="notiz-{p.k}"
												rows="2"
												maxlength={ABEND_GRENZEN.notizMax}
												placeholder="Was besprochen oder beschlossen wurde …"
												bind:value={entwurf[p.k]}
												onkeydown={(e) => notizTaste(e, p.k)}></textarea>
											<Knopf
												variante="neben"
												onclick={() => notizHinzufuegen(p.k)}
												disabled={!(entwurf[p.k] ?? '').trim()}>Notiz speichern</Knopf
											>
										</div>
									{/if}
								</div>
							{/if}
						</li>
					{/each}
				</ol>
				<span class="unsichtbar" id="griff-hilfe">Mit Pfeil hoch und runter verschieben.</span>
			{:else}
				<p class="leise">Noch keine Punkte. Was wollt ihr besprechen?</p>
			{/if}
		</section>

		<div class="seite">
			<section class="block" aria-labelledby="einl-titel">
				<h2 id="einl-titel" class="block-titel">Einladung</h2>
				{#if !postBekannt()}
					<p class="leise" role="status">Gerade nicht abrufbar, ob schon eingeladen ist.</p>
					<Knopf variante="neben" onclick={() => void postLaden()}>Noch einmal versuchen</Knopf>
				{:else if einladung?.verschickt}
					<p class="zeile">
						<span class="marke gut"><Icon name="send" groesse={14} /> Verschickt</span>
						am {kurz.format(new Date(einladung.verschickt.zeit))}
						{#if lesestand}
							· {lesestand.gelesen} von {lesestand.gesamt}
							gelesen
						{/if}
					</p>
					<p class="leise">
						{geraet.echt
							? 'Die Familien sehen Termin und Ort im Brief, wie er verschickt wurde. Ändert sich etwas, zieht ihn zurück und schickt eine neue Einladung.'
							: 'Der Termin steht im Kalender der eingeladenen Familien.'}
					</p>
					<Knopf variante="neben" onclick={() => zumBrief(einladung.id)}
						><Icon name="mail-open" groesse={18} /> Einladung ansehen</Knopf
					>
				{:else if einladung}
					<p class="zeile">
						<span class="marke entwurf"><Icon name="pen-line" groesse={14} /> Entwurf</span>
						noch nicht verschickt
					</p>
					<Knopf variante="haupt" onclick={() => zumBrief(einladung.id)}
						><Icon name="pencil" groesse={18} /> Einladung bearbeiten</Knopf
					>
				{:else if darf && !vorbei}
					<p class="leise">
						Termin, Ort und Tagesordnung kommen von hier in den Brief, die Familien sagen in der App
						zu oder ab.
					</p>
					<Knopf variante="haupt" onclick={einladen}
						><Icon name="mail" groesse={18} /> Einladung schreiben</Knopf
					>
				{:else}
					<p class="leise">Keine Einladung über den Hub.</p>
				{/if}
			</section>

			<section class="block" aria-labelledby="rm-titel">
				<h2 id="rm-titel" class="block-titel">Rückmeldungen</h2>
				{#if eingeladen && antworten.stand === 'laedt'}
					<p class="leise" role="status">Wird geladen …</p>
				{:else if eingeladen && antworten.stand === 'netz'}
					<p class="leise" role="status">Die Rückmeldungen sind gerade nicht erreichbar.</p>
					<Knopf variante="neben" onclick={() => void antworten.laden()}
						>Noch einmal versuchen</Knopf
					>
				{:else if familien.length}
					<ZusagenRing {stand} />
					{#if !eingeladen && !stand.ja && !stand.nein}
						<p class="leise">Antworten kommen, sobald die Einladung verschickt ist.</p>
					{/if}
					<button
						type="button"
						class="aufklappen"
						aria-expanded={familienOffen}
						onclick={() => (familienOffen = !familienOffen)}
					>
						<Icon name={familienOffen ? 'chevron-up' : 'chevron-down'} groesse={16} />
						{familien.length}
						{familien.length === 1 ? 'Familie' : 'Familien'} eingeladen
					</button>
					{#if familienOffen}
						<ul class="familien" transition:slide={{ duration: 160 }}>
							{#each familien as k (k.id)}
								<li>
									<span class="familie-name">{k.name}</span>
									{#if k.antwort}
										<span class="antwort" data-antwort={k.antwort}
											><Icon name={ANTWORT[k.antwort].icon} groesse={14} />{ANTWORT[k.antwort]
												.text}</span
										>
										{#if k.herkunft === 'papier'}<span class="papier">Papier</span>{/if}
									{:else}
										<span class="antwort" data-antwort="offen">Offen</span>
									{/if}
									{#if darf}
										<MehrMenue
											bezeichnung="Antwort von {k.name}"
											eintraege={[
												...(k.antwort !== 'ja'
													? [
															{
																text: 'Kommt (vom Papier)',
																icon: 'circle-check' as const,
																aktion: () => void antworten.papier(k, 'ja')
															}
														]
													: []),
												...(k.antwort !== 'nein'
													? [
															{
																text: 'Kommt nicht (vom Papier)',
																icon: 'circle-x' as const,
																aktion: () => void antworten.papier(k, 'nein')
															}
														]
													: []),
												...(k.antwort
													? [
															{
																text: 'Wieder offen',
																icon: 'history' as const,
																aktion: () => void antworten.papier(k, null)
															}
														]
													: [])
											]}
										/>
									{/if}
								</li>
							{/each}
						</ul>
					{/if}
				{:else}
					<p class="leise">
						{geraet.echt && !eingeladen
							? 'Die Familien stehen hier, sobald die Einladung verschickt ist.'
							: 'In den eingeladenen Gruppen ist noch keine Familie.'}
					</p>
				{/if}
			</section>

			<section class="block" aria-labelledby="pr-titel">
				<h2 id="pr-titel" class="block-titel">Protokoll</h2>
				{#if protokoll}
					<p class="zeile">
						{#if protokoll.verschickt}
							<span class="marke gut"><Icon name="send" groesse={14} /> Verschickt</span>
							am {kurz.format(new Date(protokoll.verschickt.zeit))}
						{:else}
							<span class="marke entwurf"><Icon name="pen-line" groesse={14} /> Entwurf</span>
							aus den Notizen
						{/if}
					</p>
					<Knopf variante="neben" onclick={() => zumBrief(protokoll.id)}
						><Icon name="notebook-pen" groesse={18} /> Protokoll öffnen</Knopf
					>
				{:else if darf}
					<p class="leise">
						{mitNotizen
							? 'Aus den Notizen wird ein Brief an die Eltern, den ihr noch anpassen könnt.'
							: 'Schreibt während des Abends Notizen zu den Punkten, daraus entsteht das Protokoll.'}
					</p>
					<Knopf variante="neben" onclick={protokollOeffnen} disabled={!mitNotizen}
						><Icon name="notebook-pen" groesse={18} /> Protokoll als Brief</Knopf
					>
				{:else}
					<p class="leise">Noch kein Protokoll.</p>
				{/if}
			</section>
		</div>
	</div>

	<AbendDialog bind:offen={bearbeitenOffen} abend={sichtbar} />
	<PunktDialog bind:offen={punktOffen} punkt={punktAlt} onspeichern={punktSpeichern} />
	<Bestaetigung
		bind:offen={loeschenOffen}
		titel="Elternabend löschen?"
		bestaetigenText="Löschen"
		gefaehrlich
		onbestaetigen={loeschen}
	>
		<p class="dialog-text">
			Tagesordnung, Notizen und Rückmeldungen gehen mit{abendBriefe(sichtbar.id).length
				? ', ebenso der Entwurf der Einladung'
				: ''}. Gleich danach könnt ihr das noch rückgängig machen.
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
	.titel {
		margin: 0;
		color: var(--text);
		font-family: var(--schrift-anzeige);
		font-size: clamp(1.6rem, 3vw, 2.2rem);
		font-weight: 400;
		line-height: 1.2;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}
	.eckdaten {
		display: flex;
		flex-wrap: wrap;
		gap: 4px var(--abstand-4);
		margin: var(--abstand-2) 0 0;
		padding: 0;
		list-style: none;
		color: var(--text-leise);
	}
	.eckdaten li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.kopf-aktionen {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.hinweis {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0 0 var(--abstand-4);
		color: var(--text-leise);
	}

	.arbeit {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(280px, 1fr);
		gap: var(--abstand-5);
		align-items: start;
	}
	.seite {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		min-width: 0;
	}
	@media (max-width: 900px) {
		.arbeit {
			grid-template-columns: minmax(0, 1fr);
			gap: var(--abstand-4);
		}
	}

	.block {
		min-width: 0;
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
		margin-bottom: 4px;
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
	.block :global(.knopf) {
		margin-top: var(--abstand-2);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
		margin: 0 0 6px;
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
	.marke.gut {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}

	/* Tagesordnung */
	.zeit-summe {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0 0 var(--abstand-3);
		color: var(--text-leise);
		font-weight: 700;
	}
	.zeit-summe.ueberzogen {
		color: var(--warnung);
	}
	.punkte {
		margin: 0;
		padding: 0;
		list-style: none;
		border-left: 2px solid var(--farbe-linie);
	}
	.punkte > li {
		position: relative;
		margin-left: -1px;
		padding: 2px 0 2px var(--abstand-2);
		background: var(--flaeche);
	}
	.punkte > li + li {
		border-top: 1px solid color-mix(in srgb, var(--farbe-linie) 60%, transparent);
	}
	.punkte > li.zieht {
		z-index: 2;
		border-radius: var(--radius-mittel);
		box-shadow: var(--schatten-schwebend);
	}
	.punkt {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 52px;
	}
	.griff {
		display: grid;
		flex: none;
		place-items: center;
		width: 28px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: var(--radius-klein, 8px);
		background: none;
		color: var(--text-leise);
		cursor: grab;
		touch-action: none;
	}
	.griff:hover,
	.griff:focus-visible {
		color: var(--text);
		background: color-mix(in srgb, var(--text) 6%, transparent);
	}
	.griff:active {
		cursor: grabbing;
	}
	.uhr {
		flex: none;
		width: 3.2em;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		color: var(--akzent);
	}
	.punkt-text {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}
	.punkt-titel {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.punkt-meta {
		font-size: var(--text-klein, 0.85rem);
		color: var(--text-leise);
	}
	.notiz-knopf {
		position: relative;
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: var(--radius-klein, 8px);
		background: none;
		color: var(--text-leise);
		cursor: pointer;
	}
	.notiz-knopf:hover,
	.notiz-knopf[aria-expanded='true'] {
		color: var(--akzent);
		background: color-mix(in srgb, var(--akzent) 8%, transparent);
	}
	.notiz-knopf:focus-visible,
	.notiz-weg:focus-visible,
	.aufklappen:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.anzahl {
		position: absolute;
		top: 5px;
		right: 4px;
		min-width: 16px;
		height: 16px;
		padding: 0 4px;
		border-radius: var(--radius-pille);
		background: var(--akzent);
		color: var(--akzent-text);
		font-size: 11px;
		font-weight: 700;
		line-height: 16px;
	}
	.notizen {
		display: grid;
		gap: var(--abstand-2);
		margin: 0 0 var(--abstand-2) calc(3.2em + 8px);
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: color-mix(in srgb, var(--akzent) 5%, var(--flaeche));
	}
	.notiz-liste {
		display: grid;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.notiz-liste li {
		display: flex;
		align-items: flex-start;
		gap: 8px;
	}
	.notiz-liste li::before {
		content: '';
		flex: none;
		width: 6px;
		height: 6px;
		margin-top: 0.55em;
		border-radius: 50%;
		background: var(--akzent);
	}
	.notiz-text {
		flex: 1;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
	.notiz-weg {
		display: grid;
		flex: none;
		place-items: center;
		width: 32px;
		height: 32px;
		border: 0;
		border-radius: var(--radius-klein, 8px);
		background: none;
		color: var(--text-leise);
		cursor: pointer;
	}
	.notiz-weg:hover {
		color: var(--warnung);
	}
	.notiz-neu {
		display: grid;
		gap: 6px;
		justify-items: start;
	}
	.notiz-neu textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 8px 10px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-klein, 8px);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		resize: vertical;
	}
	.notiz-neu textarea:focus {
		border-color: var(--akzent);
		outline: 2px solid color-mix(in srgb, var(--akzent) 30%, transparent);
	}
	.notiz-neu :global(.knopf) {
		margin-top: 0;
	}

	/* Rückmeldungen */
	.aufklappen {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		margin-top: var(--abstand-2);
		padding: 0 4px;
		border: 0;
		background: none;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.familien {
		display: grid;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.familien li {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		border-top: 1px solid var(--farbe-linie);
	}
	.familie-name {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.antwort {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px 9px;
		border-radius: var(--radius-pille);
		font-size: 0.8rem;
		font-weight: 700;
	}
	.antwort[data-antwort='ja'] {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.antwort[data-antwort='nein'] {
		background: color-mix(in srgb, var(--text) 8%, transparent);
		color: var(--text);
	}
	.antwort[data-antwort='offen'] {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.papier {
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--text-leise);
	}
	@media (max-width: 560px) {
		.block {
			padding: var(--abstand-3);
		}
		.punkte {
			border-left: 0;
		}
		.punkte > li {
			margin-left: 0;
			padding-left: 0;
		}
		.punkt {
			gap: 4px;
		}
		.griff {
			width: 24px;
		}
		.uhr {
			width: 3em;
			font-size: 0.92rem;
		}
		.notizen {
			margin-left: 0;
		}
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.dialog-text {
		margin: 0;
		color: var(--text-leise);
	}
</style>
