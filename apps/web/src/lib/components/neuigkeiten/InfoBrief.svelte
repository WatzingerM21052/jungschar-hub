<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { gruppenName } from '#lib/demo/gruppenNamen.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { gruppenFarbe } from '#lib/gruppenFarben.ts';
	import {
		alsGelesen,
		infoFehlende,
		infoStand,
		istGelesen,
		type MeineInfo
	} from '#lib/post/meine.svelte.ts';

	/*
	 * Eine Info der Leitung in den Neuigkeiten (User 6.12., Zeitleiste + Brief).
	 * Familien: ungelesen als Brief mit ganzem Text und „Gelesen“, danach ruhig
	 * mit zwei Zeilen und „Ganzen Text zeigen“. Nur der Knopf zählt als
	 * gelesen, nicht das Öffnen. Leitung: „x von y Familien haben gelesen“ und
	 * aufklappbar, wer noch fehlt. Erklärungen dazu stehen auf der
	 * Datenschutzseite, nicht hier (User 6.12.).
	 *
	 * `form`: „brief“ (Zeitleiste, Erst das Neue) oder „zettel“ (Anschlagbrett).
	 */
	let {
		info,
		leitung,
		offen = false,
		form = 'brief'
	}: {
		info: MeineInfo;
		leitung: boolean;
		/** Über „#<id>“ angesprungen: ganzer Text. */
		offen?: boolean;
		form?: 'brief' | 'zettel';
	} = $props();

	const uid = $props.id();
	const gelesen = $derived(info.bekommt && istGelesen('info', info.id));
	const ungelesen = $derived(info.bekommt && !gelesen);
	let aufgeklappt = $state(false);
	// Kurze Infos passen in zwei Zeilen: dann kein „Ganzen Text zeigen“.
	const lang = $derived(info.text.length > 160 || info.text.includes('\n'));
	const ganz = $derived(ungelesen || offen || aufgeklappt);
	const stand = $derived(leitung ? infoStand(info) : null);
	/** Wer fehlt noch? Zugeklappt sind keine Namen da. */
	let wer = $state.raw<Awaited<ReturnType<typeof infoFehlende>>>(null);
	async function werZeigen() {
		wer = wer ? null : await infoFehlende(info);
	}

	const wann = new Intl.DateTimeFormat('de-AT', {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit'
	});
</script>

<article
	id={info.id}
	class={['brief', form, { ungelesen, 'hell-bleiben': ungelesen || form === 'zettel' }]}
	style:--gruppe={gruppenFarbe(info.gruppe)}
	aria-labelledby="{uid}-titel"
>
	<div class="innen">
		<p class="oben">
			<span class="marke"><i aria-hidden="true"></i>{gruppenName(info.gruppe)}</span>
			<span>Info der Leitung · {wann.format(new Date(info.zeit))}</span>
			{#if ungelesen}<span class="neu">Neu</span>{/if}
			{#if gelesen}<span class="gelesen"><Icon name="check" groesse={14} />gelesen</span>{/if}
		</p>
		<h3 id="{uid}-titel">{info.betreff}</h3>
		<p class={['text', { kurz: !ganz }]} id="{uid}-text">{info.text}</p>
		<div class="unten">
			<span class="absender"
				><span class="initiale" aria-hidden="true">{info.von.charAt(0)}</span>{info.von}</span
			>
			<div class="knoepfe">
				{#if !ungelesen && !offen && lang}
					<button
						type="button"
						class="leise"
						aria-expanded={aufgeklappt}
						aria-controls="{uid}-text"
						onclick={() => (aufgeklappt = !aufgeklappt)}
						>{aufgeklappt ? 'Weniger zeigen' : 'Ganzen Text zeigen'}</button
					>
				{/if}
				{#if ungelesen}
					<button
						type="button"
						class="gelesen-knopf"
						onclick={() => void alsGelesen('info', info.id)}
						><Icon name="check" groesse={18} />Gelesen</button
					>
				{/if}
			</div>
		</div>
		{#if stand}
			<div class="stand">
				<span class="balken" aria-hidden="true"
					><i style:width="{stand.gesamt ? (stand.gelesen / stand.gesamt) * 100 : 0}%"></i></span
				>
				{#if stand.gelesen < stand.gesamt || stand.ohneKonto}
					<button
						type="button"
						class="leise"
						aria-expanded={!!wer}
						aria-controls="{uid}-offen"
						onclick={() => void werZeigen()}
						>{stand.gelesen} von {stand.gesamt}
						{stand.gesamt === 1 ? 'Familie hat' : 'Familien haben'} gelesen{#if stand.ohneKonto}, {mehrzahl(
								stand.ohneKonto,
								'Kind',
								'Kinder'
							)} ohne Elternkonto{/if}</button
					>
				{:else}
					<span class="alle"
						><Icon name="circle-check" groesse={16} />Alle {stand.gesamt}
						{stand.gesamt === 1 ? 'Familie hat' : 'Familien haben'} gelesen</span
					>
				{/if}
			</div>
			{#if wer}
				<div class="wer" id="{uid}-offen">
					{#if wer.offen.length}
						<p><strong>Noch nicht gelesen:</strong> {wer.offen.join(', ')}</p>
					{/if}
					{#if wer.ohneKonto.length}
						<p>
							<strong>Ohne Elternkonto, bitte persönlich Bescheid geben:</strong>
							{wer.ohneKonto.join(', ')}
						</p>
					{/if}
				</div>
			{/if}
		{/if}
	</div>
</article>

<style>
	.brief {
		scroll-margin-top: 80px;
		position: relative;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		overflow: hidden;
	}
	/* Ungelesen: Brief im Papier-Stil des Ausweises, Gruppenfarbe am Rand. */
	.brief.ungelesen {
		border-color: var(--papier-rand);
		background: var(--papier);
		box-shadow:
			inset 6px 0 0 var(--gruppe),
			0 14px 30px rgba(21, 40, 42, 0.1);
	}
	.zettel {
		border-radius: 4px;
		border-color: var(--papier-rand);
		background: var(--papier);
		box-shadow:
			0 2px 0 rgba(110, 82, 38, 0.12),
			0 10px 18px rgba(21, 40, 42, 0.1);
	}
	.zettel.ungelesen {
		background: color-mix(in srgb, var(--hinweis) 12%, var(--papier));
		border-color: color-mix(in srgb, var(--hinweis) 55%, var(--papier));
		box-shadow:
			0 2px 0 rgba(110, 82, 38, 0.12),
			0 10px 18px rgba(21, 40, 42, 0.1);
	}
	/* Pinnnadel auf dem Zettel. */
	.zettel::before {
		content: '';
		position: absolute;
		top: 8px;
		left: 50%;
		width: 14px;
		height: 14px;
		margin-left: -7px;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 35%, #e66a5f, var(--farbe-wappen-rot) 60%, #7c1e1c);
		box-shadow: 0 2px 3px rgba(0, 0, 0, 0.3);
	}
	.innen {
		display: grid;
		gap: var(--abstand-2);
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
	}
	.ungelesen .innen {
		padding-left: calc(var(--abstand-4) + 6px);
	}
	.zettel .innen,
	.zettel.ungelesen .innen {
		padding: calc(var(--abstand-4) + 8px) var(--abstand-4) var(--abstand-3);
	}
	.oben {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.marke {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-weight: 700;
		color: var(--text);
	}
	.marke i {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--gruppe);
	}
	.neu {
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--hinweis);
		color: var(--auf-hinweis);
	}
	.gelesen {
		display: inline-flex;
		align-items: center;
		gap: 3px;
		color: var(--erfolg);
		font-weight: 700;
	}
	h3 {
		margin: 0;
		font-size: 18px;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}
	.ungelesen h3,
	.zettel h3 {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
		line-height: 1.15;
	}
	.text {
		margin: 0;
		max-width: 64ch;
		line-height: 1.55;
		overflow-wrap: anywhere;
	}
	.text.kurz {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.unten {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	.ungelesen .unten,
	.zettel .unten {
		border-top: 1px dashed var(--papier-rand);
		padding-top: var(--abstand-2);
	}
	.absender {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-klein);
	}
	.initiale {
		width: 28px;
		height: 28px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: var(--navigation);
		color: #fff;
		font-family: var(--schrift-anzeige);
		font-size: var(--text-lesen);
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	button {
		font: inherit;
		cursor: pointer;
	}
	button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.leise {
		min-height: 44px;
		padding: 0 var(--abstand-1);
		border: 0;
		background: none;
		color: var(--akzent);
		font-weight: 700;
		font-size: var(--text-klein);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.gelesen-knopf {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--akzent);
		border-radius: var(--radius-pille);
		background: var(--akzent);
		color: var(--akzent-text);
		font-weight: 700;
	}
	.gelesen-knopf:hover {
		background: var(--akzent-dunkel);
		border-color: var(--akzent-dunkel);
	}
	.stand {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
		padding-top: var(--abstand-2);
		border-top: 1px solid var(--farbe-linie);
	}
	.balken {
		flex: 0 1 120px;
		height: 6px;
		border-radius: var(--radius-pille);
		background: var(--farbe-linie);
		overflow: hidden;
	}
	.balken i {
		display: block;
		height: 100%;
		background: var(--erfolg);
	}
	.alle {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--erfolg);
	}
	.wer {
		display: grid;
		gap: 0.25rem;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.wer p {
		margin: 0;
	}
	.wer strong {
		color: var(--text);
	}
</style>
