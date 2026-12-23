<script lang="ts">
	import {
		SG_ART_TEXT,
		passFelder,
		type Kapitel,
		type Spielgeschichte
	} from '#lib/demo/spielgeschichten.ts';
	import DruckBlatt from './DruckBlatt.svelte';

	/*
	 * Schneidebögen einer Spielgeschichte (Block B, neu gestaltet in H8).
	 *
	 * Pass: zwei je A4-Seite, ein Feld je Kapitel bzw. Posten. Karten: vier je
	 * Seite, für jede Leitungsrolle (Reise) bzw. die Zentrale und jeden Posten
	 * (Geländespiel). Geschnitten wird an den gestrichelten Linien.
	 */
	let {
		spielgeschichte: g,
		was,
		bunt
	}: { spielgeschichte: Spielgeschichte; was: 'pass' | 'karten'; bunt: boolean } = $props();

	const felder = $derived(passFelder(g));
	type Teil = { titel: string; text?: string; liste?: string[] };
	type Karte = {
		id: string;
		art: string;
		titel: string;
		wer?: string;
		teile: Teil[];
		gruppen: boolean;
	};
	const satz = (titel: string, text?: string): Teil[] => (text ? [{ titel, text }] : []);
	const karten = $derived.by((): Karte[] => {
		if (g.art === 'reise') {
			const alle: Kapitel[] = [g.einstieg, ...g.kapitel, g.abschluss];
			return g.rollen
				.filter((r) => r.wer === 'leitung')
				.map((r) => ({
					id: r.name,
					art: 'Rolle',
					titel: r.name,
					gruppen: false,
					teile: [
						...satz('Deine Aufgabe', r.aufgabe),
						...satz('Verkleidung', r.verkleidung),
						...satz('Nach jedem Kapitel', g.ritual),
						{
							titel: 'Deine Stichworte',
							liste: alle.flatMap((k) =>
								(k.ueberleitung ?? [])
									.filter((u) => u.rolle === r.name)
									.map((u) => `${k.titel}: ${u.stichworte}`)
							)
						}
					].filter((t: Teil) => t.text || t.liste?.length)
				}));
		}
		return [
			{
				id: 'zentrale',
				art: 'Zentrale',
				titel: g.zentrale.titel,
				gruppen: false,
				teile: [
					...satz('Deine Aufgabe', g.zentrale.aufgabe),
					...satz('Du gibst aus', g.zentrale.gibt?.join(', ')),
					...satz('Im Gelände versteckt', g.versteckt?.join(', ')),
					...satz('Geschafft, wenn', g.ziel),
					...satz('Lichtstation', g.lichtstation)
				]
			},
			...g.posten.map((p) => ({
				id: p.id,
				art: `Posten · ${p.minuten} Min`,
				titel: p.titel,
				wer: `Du bist ${p.rolle}.`,
				gruppen: true,
				teile: [
					...satz('Die Gruppe bringt', p.bringen?.was),
					...satz('Deine Aufgabe', p.aufgabe),
					...satz('Die Gruppe bekommt', p.belohnung),
					...satz(
						'Erst nach',
						p.erstNach === 'alle'
							? 'allen anderen Posten'
							: p.erstNach?.map((x) => g.posten.find((q) => q.id === x)?.titel ?? x).join(', ')
					),
					...satz('Typische Sätze', p.saetze?.map((s) => `„${s}“`).join(' ')),
					{ titel: 'Hinweise, nach und nach', liste: p.hinweise ?? [] },
					...satz('Material', p.material?.join(', ')),
					...satz('Verkleidung', g.rollen.find((r) => r.name === p.rolle)?.verkleidung)
				].filter((t: Teil) => t.text || t.liste?.length)
			}))
		];
	});
	/* Viel Text: Die Karte wird etwas kleiner gesetzt, damit nichts abgeschnitten wird. */
	const zeichen = (k: Karte) =>
		k.teile.reduce((s, t) => s + 90 + (t.text ?? t.liste?.join('') ?? '').length, 0);
</script>

<DruckBlatt art={SG_ART_TEXT[g.art]} {bunt} seite="bogen">
	{#if was === 'pass'}
		<div class="paesse" data-was="pass">
			{#each [0, 1] as n (n)}
				<section class="pass" aria-label="{g.pass.titel} {n + 1}">
					<div class="kopf">
						<p class="art">{SG_ART_TEXT[g.art]} · {g.titel}</p>
						<h2>{g.pass.titel}</h2>
						<p class="name">{g.art === 'posten' ? 'Gruppe' : 'Name'}:<i></i></p>
					</div>
					<ol class="felder" style:--spalten={Math.min(4, Math.ceil(felder.length / 2))}>
						{#each felder as f, i (i)}<li><b>{f}</b><span>{g.pass.feld}</span></li>{/each}
					</ol>
					<p class="fertig">Geschafft, wenn alle {felder.length} Felder voll sind.</p>
				</section>
			{/each}
		</div>
	{:else}
		<div class="karten" data-was="karten">
			{#each karten as k (k.id)}
				<section class="karte" class:eng={zeichen(k) > 600} class:dicht={zeichen(k) > 790}>
					<div class="kopf">
						<p class="art">{k.art}</p>
						<h2>{k.titel}</h2>
						{#if k.wer}<p class="wer">{k.wer}</p>{/if}
					</div>
					{#each k.teile as t (t.titel)}
						<h3>{t.titel}</h3>
						{#if t.text}<p>{t.text}</p>{/if}
						{#if t.liste}<ul>
								{#each t.liste as x, i (i)}<li>{x}</li>{/each}
							</ul>{/if}
					{/each}
					{#if k.gruppen}
						<div class="gruppen">
							<p>Diese Gruppen waren da</p>
							<span></span><span></span><span></span><span></span><span></span><span></span>
						</div>
					{/if}
				</section>
			{/each}
		</div>
	{/if}
</DruckBlatt>

<style>
	.karten {
		display: grid;
		grid-template-columns: 105mm 105mm;
		grid-auto-rows: 148.4mm;
	}
	.karte {
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		padding: 11mm 9mm 9mm;
		border-bottom: 0.35mm dashed #4c5c5d;
		font-size: 13pt;
		line-height: 1.38;
		break-inside: avoid;
	}
	.karte:nth-child(odd) {
		border-right: 0.35mm dashed #4c5c5d;
	}
	.karte.eng {
		font-size: 11pt;
		line-height: 1.32;
	}
	.karte.dicht {
		font-size: 9.5pt;
		line-height: 1.26;
	}
	.kopf {
		padding-bottom: 3.5mm;
		border-bottom: 0.4mm solid var(--ton);
	}
	:global(.bunt) .kopf {
		padding: 4mm 5mm;
		border: 0;
		border-radius: 3mm;
		background: var(--ton-flaeche);
	}
	.art {
		font-size: 10.5pt;
		font-weight: 700;
		color: var(--ton);
	}
	.karte h2 {
		font-size: 22pt;
		color: var(--tinte);
	}
	.karte.eng h2,
	.karte.dicht h2 {
		font-size: 18pt;
	}
	.wer {
		font-size: 11.5pt;
	}
	.karte h3 {
		margin-top: 3.2mm !important;
		font-size: 1.08em;
		color: var(--ton);
	}
	.karte.eng h3 {
		margin-top: 2.4mm !important;
	}
	.karte.dicht h3 {
		margin-top: 1.6mm !important;
	}
	.karte li + li {
		margin-top: 0.8mm;
	}
	.gruppen {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: 2mm;
		margin-top: auto;
		padding-top: 3mm;
	}
	.gruppen p {
		grid-column: 1 / -1;
		font-size: 9.5pt;
		font-weight: 700;
	}
	.gruppen span {
		height: 8.5mm;
		border: 0.4mm solid var(--tinte);
		border-radius: 2mm;
	}
	.pass {
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		height: 148.4mm;
		padding: 12mm 14mm 9mm;
		border-bottom: 0.35mm dashed #4c5c5d;
		break-inside: avoid;
	}
	.pass h2 {
		font-size: 28pt;
		color: var(--tinte);
	}
	.name {
		display: flex;
		gap: 3mm;
		margin-top: 2mm !important;
		font-size: 13pt;
		font-weight: 700;
	}
	.name i {
		flex: 1;
		border-bottom: 0.3mm solid var(--tinte);
	}
	.felder {
		flex: 1;
		display: grid;
		grid-template-columns: repeat(var(--spalten), minmax(0, 1fr));
		gap: 3.5mm;
		min-height: 0;
		margin-top: 5mm !important;
	}
	.felder li {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		padding: 2.5mm 3mm;
		border: 0.4mm solid var(--ton);
		border-radius: 3mm;
		font-size: 11pt;
		line-height: 1.25;
	}
	.felder span {
		align-self: end;
		font-size: 9pt;
		color: #4c5c5d;
	}
	.fertig {
		margin-top: 3.5mm !important;
		font-size: 11pt;
		text-align: center;
	}
</style>
