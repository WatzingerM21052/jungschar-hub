<script lang="ts">
	import { asset } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import Icon from '#lib/components/Icon.svelte';
	import {
		jahrText,
		jungscharjahr,
		ohneTrenner,
		stempelDatum,
		tagLang,
		zeitVon,
		type PassAbzeichen
	} from '#lib/pass/blaetter.ts';
	import { JZ_NAME, type Jahreszeit } from '#lib/pass/wanderkarte.ts';

	/*
	 * Dialog zum Abzeichen (User 12.12.: „lebhaft, professionell, immersiv“):
	 * oben eine kleine Szene der Jahreszeit, in der der Aufnäher groß und
	 * eingenäht leuchtet; darunter Name, Datumsstempel, die Erinnerung in
	 * Handschrift und die Beschreibung aus dem Katalog. Pfeile blättern zum
	 * vorigen oder nächsten Abzeichen. Natives <dialog>: Fokus bleibt drin,
	 * Escape und ein Klick daneben schließen. Bewegung nur beim Öffnen und
	 * nie bei `prefers-reduced-motion`.
	 */
	let {
		abzeichen,
		neu = false,
		onschliessen,
		onvorher,
		onnachher
	}: {
		abzeichen: PassAbzeichen | undefined;
		neu?: boolean;
		onschliessen: () => void;
		onvorher?: () => void;
		onnachher?: () => void;
	} = $props();

	const uid = $props.id();
	let dialog = $state<HTMLDialogElement>();

	$effect(() => {
		if (!dialog) return;
		if (abzeichen && !dialog.open) dialog.showModal();
		if (!abzeichen && dialog.open) dialog.close();
	});

	const zeit = $derived<Jahreszeit>(abzeichen ? zeitVon(abzeichen.datum) : 'herbst');
	const SZENE: Record<
		Jahreszeit,
		{ himmel: [string, string]; fern: string; nah: string; akzent: string; tinte: string }
	> = {
		herbst: {
			himmel: ['#fde3b8', '#f3b26a'],
			fern: '#d9823b',
			nah: '#a9531e',
			akzent: '#c8641f',
			tinte: '#6b2e0c'
		},
		winter: {
			himmel: ['#e6f0f7', '#b4cfe3'],
			fern: '#f4f8fb',
			nah: '#d6e4ee',
			akzent: '#3f7aa3',
			tinte: '#1d4a6b'
		},
		fruehling: {
			himmel: ['#eef8e9', '#c4e6c2'],
			fern: '#9ad18a',
			nah: '#5fa75a',
			akzent: '#4f9a52',
			tinte: '#24552a'
		},
		sommer: {
			himmel: ['#d7f0fb', '#94d2ef'],
			fern: '#8cc874',
			nah: '#4f9a4a',
			akzent: '#c58f0f',
			tinte: '#5a4108'
		}
	};
	const s = $derived(SZENE[zeit]);
	const jahr = $derived(abzeichen ? jungscharjahr(abzeichen.datum) : 0);
</script>

<dialog
	bind:this={dialog}
	class="abz-dialog"
	aria-labelledby="abz-titel-{uid}"
	onclose={onschliessen}
	onclick={(e) => {
		if (e.target === dialog) dialog?.close();
	}}
>
	{#if abzeichen}
		{@const bild = asset(abzeichenBild(abzeichen.motiv ?? abzeichen.id))}
		<article
			class="karte"
			style:--himmel-a={s.himmel[0]}
			style:--himmel-b={s.himmel[1]}
			style:--akzent={s.akzent}
			style:--zeit-tinte={s.tinte}
		>
			<div class="szene" aria-hidden="true">
				<svg class="land" viewBox="0 0 400 120" preserveAspectRatio="none">
					<path d="M0 62 C70 30 130 58 200 44 S330 22 400 46 V120 H0Z" fill={s.fern} />
					<path d="M0 92 C80 70 150 96 230 80 S350 66 400 82 V120 H0Z" fill={s.nah} />
				</svg>
				{#if zeit === 'sommer'}
					<span class="sonne"></span>
				{:else if zeit === 'herbst'}
					<span class="sonne tief"></span>
					<svg class="blaetter" viewBox="0 0 400 200">
						{#each [[40, 40, -20], [330, 30, 25], [300, 120, 60], [70, 130, -40], [360, 80, 10]] as [x, y, r], i (i)}
							<path
								transform="translate({x} {y}) rotate({r}) scale(.5)"
								d="M0 20C0 6 9-3 24-4c-1 15-10 24-24 24z"
								fill={i % 2 ? '#e0a92a' : '#c8641f'}
							/>
						{/each}
					</svg>
				{:else if zeit === 'winter'}
					<svg class="flocken" viewBox="0 0 400 200">
						{#each Array.from({ length: 26 }, (_, i) => i) as i (i)}
							<circle cx={(i * 97) % 400} cy={(i * 53) % 150} r={1.2 + (i % 3) * 0.7} fill="#fff" />
						{/each}
					</svg>
				{:else}
					<svg class="blumen" viewBox="0 0 400 200">
						{#each [[30, 168], [80, 176], [312, 170], [360, 160], [250, 182]] as [x, y], i (i)}
							<g transform="translate({x} {y})">
								<circle r="5" fill={i % 2 ? '#f0a8c0' : '#fff'} />
								<circle r="2" fill="#f2c94c" />
							</g>
						{/each}
					</svg>
				{/if}
				<span class="strahlen"></span>
			</div>

			<div class="aufnaeher">
				<span class="naht"></span>
				<img src={bild} alt="" width="168" height="168" />
				<span class="glanz" style:mask-image="url({bild})"></span>
				{#if neu}<span class="neu">Neu</span>{/if}
			</div>

			<button type="button" class="zu" aria-label="Schließen" onclick={() => dialog?.close()}>
				<Icon name="x" groesse={20} />
			</button>
			<span class="zeit-chip">{JZ_NAME[zeit]} {abzeichen.datum.slice(0, 4)}</span>

			<div class="inhalt">
				<p class="marke">Abzeichen · Jungscharjahr {jahrText(jahr)}</p>
				<div class="titelzeile">
					<h2 id="abz-titel-{uid}">{ohneTrenner(abzeichen.titel)}</h2>
					<span class="stempel">{stempelDatum(abzeichen.datum)}</span>
				</div>
				<blockquote class="erinnerung">{abzeichen.wofuer}</blockquote>
				{#if abzeichen.beschreibung}
					<p class="beschreibung">{abzeichen.beschreibung}</p>
				{/if}
				<dl class="fakten">
					<div>
						<dt><Icon name="calendar" groesse={16} /> Erlebt am</dt>
						<dd>{tagLang(abzeichen.datum)}</dd>
					</div>
					<div>
						<dt><Icon name="footprints" groesse={16} /> Jahreszeit</dt>
						<dd>{JZ_NAME[zeit]}</dd>
					</div>
				</dl>
			</div>

			{#if onvorher || onnachher}
				<footer>
					<button type="button" disabled={!onvorher} onclick={() => onvorher?.()}>
						<Icon name="chevron-left" groesse={18} /> Voriges
					</button>
					<button type="button" disabled={!onnachher} onclick={() => onnachher?.()}>
						Nächstes <Icon name="chevron-right" groesse={18} />
					</button>
				</footer>
			{/if}
		</article>
	{/if}
</dialog>

<style>
	.abz-dialog {
		width: min(520px, calc(100vw - 24px));
		max-height: calc(100dvh - 24px);
		padding: 0;
		border: 0;
		border-radius: 26px;
		background: transparent;
		overflow: visible;
		color: #15282a;
	}
	.abz-dialog::backdrop {
		background:
			radial-gradient(circle at 50% 35%, rgb(30 20 8 / 0.35), rgb(8 14 18 / 0.72)), rgb(0 0 0 / 0.2);
		backdrop-filter: blur(3px);
	}
	.karte {
		position: relative;
		max-height: calc(100dvh - 24px);
		overflow: auto;
		border-radius: 26px;
		background: #fffaf0;
		box-shadow:
			0 30px 80px -20px rgb(0 0 0 / 0.6),
			0 0 0 1px rgb(255 255 255 / 0.4) inset;
		animation: auf 0.42s cubic-bezier(0.2, 1.2, 0.4, 1);
	}
	@keyframes auf {
		from {
			opacity: 0;
			translate: 0 24px;
			scale: 0.94;
		}
	}

	/* Szene der Jahreszeit */
	.szene {
		position: relative;
		height: 210px;
		overflow: hidden;
		background: linear-gradient(var(--himmel-a), var(--himmel-b));
	}
	.land {
		position: absolute;
		inset: auto 0 0;
		width: 100%;
		height: 120px;
	}
	.blaetter,
	.flocken,
	.blumen {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.sonne {
		position: absolute;
		top: 26px;
		right: 46px;
		width: 52px;
		height: 52px;
		border-radius: 50%;
		background: #fbd65a;
		box-shadow:
			0 0 0 10px rgb(251 214 90 / 0.25),
			0 0 40px 18px rgb(251 214 90 / 0.4);
	}
	.sonne.tief {
		top: 70px;
		background: #f6a94a;
		box-shadow:
			0 0 0 10px rgb(246 169 74 / 0.22),
			0 0 40px 18px rgb(246 169 74 / 0.35);
	}
	.strahlen {
		position: absolute;
		left: 50%;
		top: 128px;
		width: 420px;
		height: 420px;
		translate: -50% -50%;
		background: repeating-conic-gradient(
			from 0deg,
			rgb(255 255 255 / 0.32) 0deg 7deg,
			transparent 7deg 22deg
		);
		mask-image: radial-gradient(circle, #000 18%, transparent 62%);
		animation: drehen 30s cubic-bezier(0.2, 0.6, 0.4, 1) both;
	}
	@keyframes drehen {
		to {
			rotate: 360deg;
		}
	}

	/* Großer Aufnäher in der Mitte, halb über der Kante. */
	.aufnaeher {
		position: absolute;
		left: 50%;
		top: 128px;
		width: 168px;
		height: 168px;
		translate: -50% -50%;
		animation: aufnaehen 0.6s cubic-bezier(0.3, 1.45, 0.5, 1) 0.08s backwards;
	}
	.aufnaeher img {
		display: block;
		width: 168px;
		height: 168px;
		filter: drop-shadow(0 10px 10px rgb(40 24 6 / 0.35));
	}
	.naht {
		position: absolute;
		inset: -9px;
		border: 2.5px dashed rgb(255 255 255 / 0.9);
		border-radius: 50%;
		box-shadow: 0 0 0 6px rgb(255 255 255 / 0.25);
	}
	@keyframes aufnaehen {
		from {
			opacity: 0;
			scale: 0.4;
			rotate: -40deg;
		}
	}
	.glanz {
		position: absolute;
		inset: 0;
		mask-size: 100% 100%;
		background: linear-gradient(
				105deg,
				transparent 42%,
				rgb(255 255 255 / 0.75) 50%,
				transparent 58%
			)
			no-repeat;
		background-size: 300% 100%;
		background-position: 100% 0;
		animation: glanz 1.2s ease-in-out 0.6s both;
	}
	@keyframes glanz {
		to {
			background-position: 0% 0;
		}
	}
	.neu {
		position: absolute;
		top: 4px;
		right: -18px;
		padding: 4px 12px;
		border-radius: var(--radius-pille);
		background: #fdc638;
		color: #15282a;
		font-size: var(--text-etikett);
		font-weight: 700;
		box-shadow: 0 3px 8px rgb(0 0 0 / 0.2);
		rotate: 8deg;
	}
	.zu {
		position: absolute;
		top: 12px;
		right: 12px;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.85);
		color: #15282a;
		cursor: pointer;
		box-shadow: 0 2px 8px rgb(0 0 0 / 0.15);
		backdrop-filter: blur(4px);
	}
	.zu:hover {
		background: #fff;
	}
	.zeit-chip {
		position: absolute;
		top: 16px;
		left: 16px;
		padding: 6px 12px;
		border-radius: var(--radius-pille);
		background: rgb(255 255 255 / 0.85);
		color: var(--zeit-tinte);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		backdrop-filter: blur(4px);
	}

	.inhalt {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 64px 30px 24px;
		background:
			radial-gradient(rgb(110 82 38 / 0.05) 1px, transparent 1px) 0 0 / 6px 6px,
			#fffaf0;
	}
	.marke {
		margin: 0;
		text-align: center;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #6e5226;
	}
	.titelzeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 8px 16px;
		margin-top: -6px;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 34px;
		line-height: 1.1;
		color: #0b4a50;
		text-align: center;
	}
	.stempel {
		padding: 4px 10px;
		border: 2px solid #2f4f8f;
		border-radius: 5px;
		color: #2f4f8f;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.12em;
		rotate: -6deg;
		opacity: 0.85;
	}
	.erinnerung {
		position: relative;
		margin: 4px 0 0;
		padding: 14px 18px 14px 44px;
		border-radius: 14px;
		background: color-mix(in srgb, var(--akzent) 10%, #fffaf0);
		font-family: 'Patrick Hand', var(--schrift-anzeige);
		font-size: 23px;
		line-height: 1.25;
		color: #2f3f40;
	}
	.erinnerung::before {
		content: '„';
		position: absolute;
		left: 14px;
		top: -2px;
		font-family: var(--schrift-anzeige);
		font-size: 52px;
		line-height: 1;
		color: var(--akzent);
	}
	.beschreibung {
		margin: 0;
		font-size: 15.5px;
		line-height: 1.6;
		color: #2a3b3d;
	}
	.fakten {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
		margin: 2px 0 0;
	}
	.fakten div {
		padding: 10px 14px;
		border: 1px solid #eadcbc;
		border-radius: 12px;
		background: #fffdf8;
	}
	.fakten dt {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #6e5226;
	}
	.fakten dd {
		margin: 3px 0 0;
		font-weight: 700;
	}
	footer {
		display: flex;
		justify-content: space-between;
		gap: 8px;
		padding: 12px 18px 16px;
		border-top: 1px dashed #e0cfa8;
		background: #fffaf0;
	}
	footer button {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 0 16px;
		border: 0;
		border-radius: var(--radius-pille);
		background: transparent;
		color: #0b4a50;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	footer button:hover:not(:disabled) {
		background: rgb(1 154 170 / 0.1);
	}
	footer button:disabled {
		visibility: hidden;
	}
	button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	@media (max-width: 420px) {
		.inhalt {
			padding: 60px 18px 20px;
		}
		h2 {
			font-size: 28px;
		}
		.fakten {
			grid-template-columns: 1fr;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.karte,
		.aufnaeher,
		.glanz,
		.strahlen {
			animation: none;
		}
	}

	/*
	 * Nachtfassung (13.12.): Erinnerungskarte als Nachtpapier, die Szene oben
	 * im Mondlicht, das Abzeichen selbst bleibt in seinen Farben.
	 */
	:global(:root[data-modus='dunkel']) .abz-dialog {
		color: #e6eeed;
	}
	:global(:root[data-modus='dunkel']) .karte,
	:global(:root[data-modus='dunkel']) .inhalt,
	:global(:root[data-modus='dunkel']) footer {
		background: #1d2829;
	}
	:global(:root[data-modus='dunkel']) .inhalt {
		background:
			radial-gradient(rgb(255 255 255 / 0.03) 1px, transparent 1px) 0 0 / 6px 6px,
			#1d2829;
	}
	:global(:root[data-modus='dunkel']) .szene {
		filter: brightness(0.62) saturate(0.8);
	}
	:global(:root[data-modus='dunkel']) .marke,
	:global(:root[data-modus='dunkel']) .fakten dt {
		color: #d8c39a;
	}
	:global(:root[data-modus='dunkel']) h2 {
		color: #bfe6e8;
	}
	:global(:root[data-modus='dunkel']) .stempel {
		border-color: #9db4e8;
		color: #9db4e8;
	}
	:global(:root[data-modus='dunkel']) .erinnerung {
		background: color-mix(in srgb, var(--akzent) 16%, #1d2829);
		color: #e6eeed;
	}
	:global(:root[data-modus='dunkel']) .beschreibung {
		color: #c9d6d6;
	}
	:global(:root[data-modus='dunkel']) .fakten div {
		border-color: #34433f;
		background: #243031;
	}
	:global(:root[data-modus='dunkel']) footer {
		border-top-color: #3a4a47;
	}
	:global(:root[data-modus='dunkel']) footer button {
		color: #9fdde2;
	}
	:global(:root[data-modus='dunkel']) footer button:hover:not(:disabled) {
		background: rgb(159 221 226 / 0.1);
	}
	:global(:root[data-modus='dunkel']) .zu,
	:global(:root[data-modus='dunkel']) .zeit-chip {
		background: rgb(20 30 32 / 0.82);
		color: #e6eeed;
	}
	:global(:root[data-modus='dunkel']) .zu:hover {
		background: #142022;
	}
</style>
