<script lang="ts">
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Icon from '#lib/components/Icon.svelte';

	/*
	 * Legende unter dem Minis-Plan (Rework P9c2, E-P9c2-4): alle Zeichen und
	 * Farben des Plans in Worten. „Eure Dienstwoche“ nur, wo eigene Minis
	 * dabei sind; Obermini nur, wenn es welche gibt.
	 * D4 (Spez. §3): Die Zeit im Kirchenjahr trägt die Farbe der Datumsmarke,
	 * der Strich links steht nur noch bei Wochen mit zwei Zeiten.
	 * User 30.11.: kompakter als Dialog hinter „Zeichen ⓘ“ statt immer sichtbar.
	 */
	let {
		eigeneText = '',
		obermini = false
	}: {
		/** Z. B. „eure Dienstwoche“; leer ⇒ ohne diese Zeile. */
		eigeneText?: string;
		obermini?: boolean;
	} = $props();

	const farben = [
		{ farbe: 'violett', text: 'violett Advent/Fastenzeit' },
		{ farbe: 'weiss', text: 'gold Weihnachten/Ostern' },
		{ farbe: 'gruen', text: 'grün Jahreskreis' },
		{ farbe: 'rot', text: 'rot Pfingsten' }
	] as const;
	// Svelte kürzt Rand-Leerraum in Elementen: Leerzeichen als Ausdruck.
	const LEER = ' ';
</script>

<div class="ausloeser">
	<Erklaerung titel="Zeichen im Plan" label="Zeichen">
		<!-- Safari nimmt Listen ohne Aufzählungszeichen sonst die Listenrolle. -->
		<ul class="legende" role="list" aria-label="Legende">
			{#if eigeneText}
				<li><span class="eigene">fett, gelb hinterlegt</span>{LEER}= {eigeneText}</li>
			{/if}
			<li>+ Mini in Vorbereitung, läuft zusätzlich mit</li>
			{#if obermini}
				<li>
					<span class="zeichen" aria-hidden="true"
						><Icon name="shield-check" groesse="0.95em" /></span
					>
					Obermini
				</li>
			{/if}
			<li><span class="stern" aria-hidden="true">✦</span> Feier- oder Gedenktag</li>
			<li>
				<span class="strich-muster" aria-hidden="true"
					><span class="muster-violett"></span><span class="muster-weiss"></span></span
				>
				geteilter Strich: die Zeit wechselt in der Woche
			</li>
			<li class="farben">
				<!-- Klammern im ersten bzw. letzten Muster, damit sie nie allein umbrechen. -->
				Farbe der Datumsmarke: Zeit im Kirchenjahr {#each farben as f, i (f.farbe)}{i
						? ', '
						: ''}<span class="farbe"
						>{i === 0 ? '(' : ''}<span class="muster muster-{f.farbe}" aria-hidden="true"
						></span>{f.text}{i === farben.length - 1 ? ')' : ''}</span
					>{/each}
			</li>
		</ul>
	</Erklaerung>
</div>

<style>
	.ausloeser {
		display: flex;
		justify-content: flex-start;
	}
	/* Im Dialog: eine Zeile je Zeichen. */
	.legende {
		margin: 0;
		padding: 0;
		list-style: none;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		color: var(--text);
		line-height: 1.45;
	}
	.legende li {
		display: inline-flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0 var(--abstand-1);
	}
	/* Der Satz zum Strich fließt als Text, die Farbmuster bleiben bei ihrem Wort. */
	.legende li.farben {
		display: block;
	}
	.eigene {
		font-weight: 700;
		color: var(--text-stark);
		background: var(--hinweis-flaeche);
		padding: 0 var(--abstand-1);
		border-radius: var(--radius-klein);
	}
	.zeichen {
		display: inline-flex;
		color: var(--akzent);
	}
	.stern {
		color: var(--farbe-wappen-rot);
	}
	.farbe {
		white-space: nowrap;
	}
	/* Kleine Muster wie die Datumsmarke (helle Fläche, Radius wie die Marke im Kleinen). */
	.muster {
		display: inline-block;
		width: 0.95em;
		height: 0.95em;
		/* Abstand nur zum Wort, damit die Klammer am Muster bleibt. */
		margin-right: 4px;
		vertical-align: -0.12em;
		border-radius: 4px;
	}
	.muster.muster-violett {
		background: var(--liturgie-violett-hell);
		box-shadow: inset 0 0 0 1px var(--liturgie-violett);
	}
	.muster.muster-gruen {
		background: var(--liturgie-gruen-hell);
		box-shadow: inset 0 0 0 1px var(--liturgie-gruen);
	}
	.muster.muster-rot {
		background: var(--liturgie-rot-hell);
		box-shadow: inset 0 0 0 1px var(--liturgie-rot);
	}
	.muster.muster-weiss {
		background: var(--liturgie-weiss-hell);
		box-shadow: inset 0 0 0 1px var(--liturgie-weiss-rand);
	}
	/* Der geteilte Strich wie in der Woche: zwei Teile, Gold mit Rand. */
	.strich-muster {
		display: inline-flex;
		flex-direction: column;
		gap: 1px;
		width: 5px;
		height: 0.95em;
	}
	.strich-muster span {
		flex: 1;
	}
	.strich-muster .muster-violett {
		background: var(--liturgie-violett);
		border-radius: 3px 3px 0 0;
	}
	.strich-muster .muster-weiss {
		background: var(--liturgie-weiss);
		box-shadow: 0 0 0 1px var(--liturgie-weiss-rand);
		border-radius: 0 0 3px 3px;
	}
</style>
