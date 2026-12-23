<script lang="ts">
	/*
	 * Skizze einer Design-Variante für die Design-Werkstatt (User 6.12.):
	 * gezeichnete Mini-Seite statt Screenshot, damit sie in jedem Theme und
	 * jeder Größe stimmt. Groß (Bühne) mit Bewegung: Teile tauchen nacheinander
	 * auf, Wolken ziehen, Punkte pulsieren. Klein (Kartenbild) ruhig. Bei
	 * „weniger Bewegung“ steht alles still. Rein dekorativ (`aria-hidden`), was
	 * die Variante ist, steht als Text daneben.
	 */
	let { schluessel, klein = false }: { schluessel: string; klein?: boolean } = $props();
	const uid = $props.id();
	const clip = (n: string) => `${uid}-${n}`;
</script>

<!-- Motiv: Himmel, zwei Hügel, Sonne, in einem abgerundeten Rahmen. -->
{#snippet motiv(id: string, x: number, y: number, w: number, h: number, r = 6, ton = 'tag')}
	<clipPath id={clip(id)}><rect {x} {y} width={w} height={h} rx={r} /></clipPath>
	<g clip-path="url(#{clip(id)})">
		<rect class={ton === 'abend' ? 'himmel-abend' : 'himmel'} {x} {y} width={w} height={h} />
		<circle class="sonne" cx={x + w * 0.74} cy={y + h * 0.32} r={Math.max(3, h * 0.13)} />
		<path
			class="huegel1"
			d="M{x} {y + h * 0.72} Q{x + w * 0.3} {y + h * 0.42} {x + w * 0.62} {y + h * 0.68} T{x +
				w} {y + h * 0.58} V{y + h} H{x} Z"
		/>
		<path
			class="huegel2"
			d="M{x} {y + h * 0.86} Q{x + w * 0.45} {y + h * 0.62} {x + w} {y + h * 0.84} V{y + h} H{x} Z"
		/>
	</g>
{/snippet}

{#snippet zeile(x: number, y: number, w: number, stark = false, h = 5)}
	<rect class={stark ? 'zeile-stark' : 'zeile'} {x} {y} width={w} height={h} rx={h / 2} />
{/snippet}

<svg
	class="skizze"
	class:lebt={!klein}
	viewBox="0 0 320 200"
	preserveAspectRatio="xMidYMid meet"
	aria-hidden="true"
	focusable="false"
>
	{#if schluessel === 'leitungsraum:uebersicht'}
		<rect class="grund" width="320" height="200" />
		{@render zeile(16, 14, 70, true, 8)}
		<rect class="karte" x="150" y="10" width="154" height="16" rx="8" />
		<g class="auf" style="--i:0">
			<rect class="karte" x="16" y="36" width="182" height="70" rx="8" />
			<rect class="akzent" x="24" y="46" width="80" height="22" rx="6" />
			<rect class="akzent" x="110" y="46" width="80" height="22" rx="6" />
			{@render zeile(24, 78, 60)}
			{@render zeile(110, 78, 60)}
			{@render zeile(24, 92, 46)}
			{@render zeile(110, 92, 50)}
		</g>
		<g class="auf" style="--i:1">
			<rect class="karte" x="16" y="114" width="182" height="74" rx="8" />
			{@render zeile(46, 124, 90, true)}
			{@render zeile(46, 133, 60)}
			<circle class="punkt-neu" cx="32" cy="130" r="6" />
			{@render zeile(46, 144, 90, true)}
			{@render zeile(46, 153, 60)}
			<circle class="punkt-neu" cx="32" cy="150" r="6" />
			{@render zeile(46, 164, 90, true)}
			{@render zeile(46, 173, 60)}
			<circle class="punkt-neu" cx="32" cy="170" r="6" />
		</g>
		<g class="auf" style="--i:2">
			<rect class="karte" x="208" y="36" width="46" height="33" rx="8" />
			{@render zeile(215, 44, 20)}
			{@render zeile(215, 54, 28, true)}
		</g>
		<g class="auf" style="--i:2">
			<rect class="karte" x="208" y="73" width="46" height="33" rx="8" />
			{@render zeile(215, 81, 20)}
			{@render zeile(215, 91, 28, true)}
		</g>
		<g class="auf" style="--i:2">
			<rect class="karte" x="258" y="36" width="46" height="33" rx="8" />
			{@render zeile(265, 44, 20)}
			{@render zeile(265, 54, 28, true)}
		</g>
		<g class="auf" style="--i:2">
			<rect class="karte" x="258" y="73" width="46" height="33" rx="8" />
			{@render zeile(265, 81, 20)}
			{@render zeile(265, 91, 28, true)}
		</g>
		<g class="auf" style="--i:3">
			<rect class="karte" x="208" y="114" width="96" height="74" rx="8" />
			<rect class="papier" x="215" y="130" width="24" height="34" rx="2" />
			<rect class="papier" x="244" y="124" width="24" height="34" rx="2" />
			<rect class="papier" x="273" y="132" width="24" height="34" rx="2" />
		</g>
	{:else if schluessel === 'leitungsraum:stunde'}
		<rect class="grund" width="320" height="200" />
		{@render zeile(16, 14, 70, true, 8)}
		<g class="auf" style="--i:0">
			<rect class="karte" x="16" y="34" width="186" height="154" rx="8" />
			{@render motiv('ls1', 16, 34, 186, 52, 8)}
			<rect class="papier" x="26" y="70" width="34" height="38" rx="5" />
			<rect class="akzent" x="26" y="70" width="34" height="11" rx="5" />
			{@render zeile(70, 94, 90, true)}
			<rect class="akzent" x="26" y="118" width="37" height="30" rx="6" />
			<rect class="akzent" x="69" y="118" width="37" height="30" rx="6" />
			<rect class="akzent" x="112" y="118" width="37" height="30" rx="6" />
			<rect class="akzent" x="155" y="118" width="37" height="30" rx="6" />
			{@render zeile(26, 160, 70)}
			{@render zeile(26, 172, 110)}
		</g>
		<g class="auf" style="--i:1">
			<rect class="karte" x="212" y="34" width="92" height="84" rx="8" />
			{@render zeile(222, 46, 60, true)}
			{@render zeile(222, 64, 60)}
			{@render zeile(222, 82, 60)}
			{@render zeile(222, 100, 60)}
		</g>
		<g class="auf" style="--i:2">
			<rect class="karte" x="212" y="126" width="92" height="62" rx="8" />
			{@render zeile(222, 138, 50, true)}
			{@render zeile(222, 152, 64)}
			{@render zeile(222, 166, 42)}
		</g>
	{:else if schluessel === 'leitungsraum:tafel'}
		<rect class="grund" width="320" height="200" />
		{@render zeile(16, 14, 70, true, 8)}
		<g class="auf" style="--i:0">
			<rect class="karte" x="16" y="34" width="92" height="22" rx="8" />
			{@render zeile(26, 43, 50, true)}
		</g>
		<g class="auf" style="--i:0">
			<rect class="karte" x="114" y="34" width="92" height="22" rx="8" />
			{@render zeile(124, 43, 50, true)}
		</g>
		<g class="auf" style="--i:0">
			<rect class="karte" x="212" y="34" width="92" height="22" rx="8" />
			{@render zeile(222, 43, 50, true)}
		</g>
		<g class="auf" style="--i:1">
			<rect class="karte" x="16" y="64" width="288" height="78" rx="8" />
			<circle class="punkt-neu" cx="32" cy="80" r="7" />
			{@render zeile(46, 78, 50, true)}
			{@render zeile(120, 78, 44)}
			<rect class="akzent" x="186" y="74" width="40" height="12" rx="6" />
			<rect class="akzent" x="240" y="74" width="40" height="12" rx="6" />
			<circle class="punkt-neu" cx="32" cy="103" r="7" />
			{@render zeile(46, 101, 50, true)}
			{@render zeile(120, 101, 44)}
			<rect class="akzent" x="186" y="97" width="40" height="12" rx="6" />
			<rect class="akzent" x="240" y="97" width="40" height="12" rx="6" />
			<circle class="punkt-neu" cx="32" cy="126" r="7" />
			{@render zeile(46, 124, 50, true)}
			{@render zeile(120, 124, 44)}
			<rect class="akzent" x="186" y="120" width="40" height="12" rx="6" />
			<rect class="akzent" x="240" y="120" width="40" height="12" rx="6" />
		</g>
		<g class="auf" style="--i:2">
			<rect class="karte" x="16" y="150" width="69" height="38" rx="8" />
			{@render zeile(24, 160, 36, true)}
			{@render zeile(24, 173, 46)}
		</g>
		<g class="auf" style="--i:2">
			<rect class="karte" x="89" y="150" width="69" height="38" rx="8" />
			{@render zeile(97, 160, 36, true)}
			{@render zeile(97, 173, 46)}
		</g>
		<g class="auf" style="--i:2">
			<rect class="karte" x="162" y="150" width="69" height="38" rx="8" />
			{@render zeile(170, 160, 36, true)}
			{@render zeile(170, 173, 46)}
		</g>
		<g class="auf" style="--i:2">
			<rect class="karte" x="235" y="150" width="69" height="38" rx="8" />
			{@render zeile(243, 160, 36, true)}
			{@render zeile(243, 173, 46)}
		</g>
	{:else if schluessel === 'leitungsraum:woche'}
		<rect class="grund" width="320" height="200" />
		{@render zeile(16, 14, 70, true, 8)}
		<g class="auf" style="--i:0">
			<rect class="karte" x="16.0" y="34" width="38" height="74" rx="8" />
			{@render zeile(23.0, 44, 14, true)}
		</g>
		<g class="auf" style="--i:0">
			<rect class="karte" x="57.5" y="34" width="38" height="74" rx="8" />
			{@render zeile(64.5, 44, 14, true)}
			<rect class="akzent" x="62.5" y="60" width="28" height="22" rx="4" />
		</g>
		<g class="auf" style="--i:0">
			<rect class="karte" x="99.0" y="34" width="38" height="74" rx="8" />
			{@render zeile(106.0, 44, 14, true)}
		</g>
		<g class="auf" style="--i:0">
			<rect class="karte" x="140.5" y="34" width="38" height="74" rx="8" />
			{@render zeile(147.5, 44, 14, true)}
			<rect class="akzent" x="145.5" y="60" width="28" height="22" rx="4" />
		</g>
		<g class="auf" style="--i:0">
			<rect class="karte" x="182.0" y="34" width="38" height="74" rx="8" />
			{@render zeile(189.0, 44, 14, true)}
			<rect class="akzent" x="187.0" y="60" width="28" height="22" rx="4" />
		</g>
		<g class="auf" style="--i:0">
			<rect class="karte" x="223.5" y="34" width="38" height="74" rx="8" />
			{@render zeile(230.5, 44, 14, true)}
		</g>
		<g class="auf" style="--i:0">
			<rect class="karte" x="265.0" y="34" width="38" height="74" rx="8" />
			{@render zeile(272.0, 44, 14, true)}
		</g>
		<g class="auf" style="--i:1">
			<rect class="karte" x="16" y="116" width="182" height="72" rx="8" />
			{@render zeile(28, 128, 70, true)}
			{@render zeile(28, 144, 130)}
			{@render zeile(28, 158, 110)}
			{@render zeile(28, 172, 120)}
		</g>
		<g class="auf" style="--i:2">
			<rect class="karte" x="208" y="116" width="96" height="72" rx="8" />
			{@render zeile(220, 128, 50, true)}
			{@render zeile(220, 144, 66)}
			{@render zeile(220, 158, 56)}
		</g>
	{:else if schluessel === 'leitungsraum:klassisch'}
		<rect class="grund" width="320" height="200" />
		{@render zeile(16, 14, 70, true, 8)}
		<g class="auf" style="--i:0">
			<rect class="karte" x="16" y="34" width="104" height="50" rx="8" />
			{@render zeile(28, 46, 30, true)}
			{@render zeile(28, 60, 70)}
			{@render zeile(28, 70, 54)}
		</g>
		<g class="auf" style="--i:0">
			<rect class="karte" x="126" y="34" width="72" height="50" rx="8" />
			{@render zeile(136, 46, 40, true)}
			{@render zeile(136, 60, 46)}
		</g>
		<g class="auf" style="--i:1">
			<rect class="karte" x="16" y="92" width="89" height="44" rx="8" />
			<circle class="punkt-neu" cx="32" cy="108" r="7" />
			{@render zeile(46, 104, 44, true)}
			{@render zeile(46, 114, 34)}
		</g>
		<g class="auf" style="--i:1">
			<rect class="karte" x="109" y="92" width="89" height="44" rx="8" />
			<circle class="punkt-neu" cx="125" cy="108" r="7" />
			{@render zeile(139, 104, 44, true)}
			{@render zeile(139, 114, 34)}
		</g>
		<g class="auf" style="--i:1">
			<rect class="karte" x="16" y="142" width="89" height="44" rx="8" />
			<circle class="punkt-neu" cx="32" cy="158" r="7" />
			{@render zeile(46, 154, 44, true)}
			{@render zeile(46, 164, 34)}
		</g>
		<g class="auf" style="--i:1">
			<rect class="karte" x="109" y="142" width="89" height="44" rx="8" />
			<circle class="punkt-neu" cx="125" cy="158" r="7" />
			{@render zeile(139, 154, 44, true)}
			{@render zeile(139, 164, 34)}
		</g>
		<g class="auf" style="--i:2">
			<rect class="karte" x="208" y="34" width="96" height="154" rx="8" />
			{@render zeile(220, 46, 64, true)}
			{@render zeile(220, 66, 64)}
			{@render zeile(220, 86, 64)}
			{@render zeile(220, 106, 64, true)}
			{@render zeile(220, 126, 64)}
			{@render zeile(220, 146, 64)}
			{@render zeile(220, 166, 64, true)}
		</g>
	{:else if schluessel === 'neuigkeiten:zeitleiste'}
		<rect class="grund" width="320" height="200" />
		{@render zeile(44, 14, 46, false, 6)}
		<rect class="linie" x="27" y="26" width="2" height="168" rx="1" />
		<g class="auf" style="--i:0">
			<rect class="brief" x="44" y="30" width="262" height="54" rx="10" />
			<rect class="papier" x="56" y="42" width="34" height="26" rx="3" />
			<path class="strich" d="M56 43 L73 57 L90 43" />
			{@render zeile(100, 44, 120, true)}
			{@render zeile(100, 56, 150)}
			<rect class="akzent" x="242" y="62" width="52" height="14" rx="7" />
			<circle class="punkt-neu puls" cx="28" cy="57" r="6" />
		</g>
		<g class="auf" style="--i:1">
			<rect class="karte" x="44" y="94" width="262" height="44" rx="10" />
			{@render motiv('n1', 234, 94, 72, 44, 10)}
			{@render zeile(56, 106, 110, true)}
			{@render zeile(56, 118, 140)}
			<circle class="punkt" cx="28" cy="116" r="5" />
		</g>
		<g class="auf" style="--i:2">
			<rect class="karte" x="44" y="148" width="262" height="44" rx="10" />
			{@render motiv('n2', 234, 148, 72, 44, 10, 'abend')}
			{@render zeile(56, 160, 90, true)}
			{@render zeile(56, 172, 130)}
			<circle class="punkt" cx="28" cy="170" r="5" />
		</g>
	{:else if schluessel === 'neuigkeiten:neu-zuerst'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="hervor" x="16" y="14" width="288" height="84" rx="14" />
			{@render motiv('z1', 26, 24, 104, 64, 10)}
			<rect class="akzent" x="142" y="28" width="34" height="13" rx="6.5" />
			{@render zeile(142, 50, 120, true, 7)}
			{@render zeile(142, 64, 140)}
			{@render zeile(142, 75, 96)}
			<circle class="punkt-neu puls" cx="292" cy="26" r="5" />
		</g>
		{@render zeile(18, 110, 60, false, 6)}
		{#each [122, 148, 174] as y, i (y)}
			<g class="auf" style="--i:{i + 1}">
				<rect class="karte" x="16" {y} width="288" height="22" rx="6" />
				{@render motiv(`zr${i}`, 22, y + 3, 30, 16, 3)}
				{@render zeile(60, y + 6, 100 - i * 12, true, 4)}
				{@render zeile(60, y + 13, 140 - i * 20, false, 3)}
				<path class="strich-akzent" d="M290 {y + 7} l4 4 l-4 4" />
			</g>
		{/each}
	{:else if schluessel === 'neuigkeiten:brett'}
		<rect class="kork" width="320" height="200" />
		<rect class="kork-rand" x="4" y="4" width="312" height="192" rx="8" />
		<g class="auf" style="--i:0" transform="rotate(-4 75 63)">
			<rect class="gelb" x="28" y="28" width="94" height="72" rx="2" />
			{@render zeile(38, 46, 70, true)}
			{@render zeile(38, 58, 62)}
			{@render zeile(38, 68, 50)}
			<circle class="pin" cx="75" cy="34" r="5" />
		</g>
		<g class="auf" style="--i:1" transform="rotate(3 180 66)">
			<rect class="foto" x="140" y="22" width="82" height="90" rx="2" />
			{@render motiv('b1', 147, 29, 68, 56, 1)}
			{@render zeile(150, 94, 50, true, 4)}
			<rect class="klebe" x="162" y="16" width="38" height="12" rx="2" />
		</g>
		<g class="auf" style="--i:2" transform="rotate(-2 264 70)">
			<rect class="papier" x="232" y="40" width="68" height="60" rx="5" />
			<line class="perfo" x1="252" y1="44" x2="252" y2="96" />
			{@render zeile(258, 54, 34, true, 4)}
			{@render zeile(258, 64, 28, false, 4)}
			<rect class="akzent" x="238" y="56" width="8" height="26" rx="2" />
			<circle class="pin" cx="266" cy="44" r="4" />
		</g>
		<g class="auf" style="--i:3" transform="rotate(2 100 146)">
			<rect class="papier" x="44" y="116" width="110" height="64" rx="3" />
			{@render zeile(54, 130, 80, true)}
			{@render zeile(54, 142, 88)}
			{@render zeile(54, 152, 60)}
			<circle class="pin" cx="99" cy="120" r="4" />
		</g>
		<g class="auf" style="--i:4" transform="rotate(-3 220 150)">
			<rect class="foto" x="178" y="118" width="88" height="66" rx="2" />
			{@render motiv('b2', 184, 124, 76, 44, 1, 'abend')}
			<rect class="klebe" x="204" y="112" width="36" height="11" rx="2" />
		</g>
	{:else if schluessel === 'minisplan:zeitleiste'}
		<rect class="grund" width="320" height="200" />
		<rect class="linie" x="23" y="18" width="2" height="172" rx="1" />
		{#each [{ y: 16, ton: 'gruen', n: 1 }, { y: 82, ton: 'violett', n: 2 }, { y: 162, ton: 'violett', n: 1 }] as w, i (w.y)}
			<g class="auf" style="--i:{i}">
				<circle class="{w.ton} {i === 1 ? 'jetzt' : ''}" cx="24" cy={w.y + 8} r="7" />
				{@render zeile(42, w.y + 4, 80, true, 7)}
				{#each Array.from({ length: w.n }, (_v, k) => k) as j (j)}
					{@const ry = w.y + 18 + j * 30}
					<rect class="karte" x="42" y={ry} width="262" height="26" rx="6" />
					{@render zeile(50, ry + 7, 22, true, 5)}
					{@render zeile(50, ry + 15, 16, false, 4)}
					{@render zeile(82, ry + 10, 70, true, 5)}
					{#each [0, 1, 2, 3] as k (k)}
						<circle
							class={i === 1 && j === 1 && k === 3 ? 'offen' : 'platz'}
							cx={214 + k * 14}
							cy={ry + 13}
							r="6"
						/>
					{/each}
					<rect class="gut" x="274" y={ry + 8} width="24" height="10" rx="5" />
				{/each}
			</g>
		{/each}
	{:else if schluessel === 'minisplan:wochenband'}
		<rect class="grund" width="320" height="200" />
		{#each [{ y: 12, ton: 'gruen' }, { y: 74, ton: 'violett' }, { y: 136, ton: 'violett' }] as w, i (w.y)}
			<g class="auf" style="--i:{i}">
				<rect
					class="karte {i === 1 ? 'jetzt-rand' : ''}"
					x="14"
					y={w.y}
					width="292"
					height="54"
					rx="12"
				/>
				<clipPath id={clip(`wb${i}`)}
					><rect x="14" y={w.y} width="292" height="54" rx="12" /></clipPath
				>
				<rect
					class={w.ton}
					x="14"
					y={w.y}
					width="66"
					height="54"
					clip-path="url(#{clip(`wb${i}`)})"
				/>
				<rect class="weiss-zeile" x="24" y={w.y + 12} width="30" height="4" rx="2" />
				<rect class="weiss-zeile stark" x="24" y={w.y + 22} width="40" height="10" rx="3" />
				<rect class="weiss-zeile" x="24" y={w.y + 38} width="36" height="4" rx="2" />
				{@render zeile(92, w.y + 18, 70, true)}
				{@render zeile(92, w.y + 30, 54)}
				<rect class="linie" x="184" y={w.y + 8} width="1.5" height="38" />
				{@render zeile(194, w.y + 14, 52, true, 5)}
				<rect class="gut" x="262" y={w.y + 12} width="34" height="10" rx="5" />
				{@render zeile(194, w.y + 32, 40, true, 5)}
				<rect
					class={i === 2 ? 'fehlt' : 'gut'}
					x="262"
					y={w.y + 30}
					width="34"
					height="10"
					rx="5"
				/>
			</g>
		{/each}
	{:else if schluessel === 'minisplan:messbuch'}
		<rect class="grund" width="320" height="200" />
		<rect class="creme" x="12" y="10" width="296" height="182" rx="8" />
		<rect class="buch-rand" x="12" y="10" width="296" height="182" rx="8" />
		<rect class="falz" x="159" y="14" width="2" height="174" />
		<g class="band">
			<path class="violett" d="M262 10 h12 v44 l-6 -6 l-6 6 Z" />
		</g>
		{#each [24, 144 + 24] as x, s (x)}
			{#each [0, 1] as b (b)}
				{@const y = 24 + b * 84}
				<g class="auf" style="--i:{s * 2 + b}">
					<rect class="titel-serif" x={x - 2} {y} width="74" height="9" rx="2" />
					<rect class="ocker" x={x + 92} y={y + 2} width="26" height="5" rx="2.5" />
					<rect class="buch-linie" x={x - 2} y={y + 15} width="124" height="1" />
					{@render zeile(x - 2, y + 22, 100, false, 4)}
					{#each [0, 1] as r (r)}
						<line
							class="punktiert"
							x1={x - 2}
							y1={y + 46 + r * 16}
							x2={x + 122}
							y2={y + 46 + r * 16}
						/>
						<rect class="ocker" x={x - 2} y={y + 35 + r * 16} width="24" height="4" rx="2" />
						{@render zeile(x + 28, y + 34 + r * 16, 54, true, 5)}
						<rect class="gut" x={x + 98} y={y + 34 + r * 16} width="22" height="7" rx="3.5" />
					{/each}
				</g>
			{/each}
		{/each}
	{:else if schluessel.startsWith('plankopf:')}
		{@const form = schluessel.slice(9)}
		<rect class="grund" width="320" height="200" />
		{#if form === 'band'}
			<g class="auf" style="--i:0">
				<rect class="karte" x="14" y="12" width="292" height="176" rx="14" />
				<clipPath id={clip('kb')}><rect x="14" y="12" width="292" height="176" rx="14" /></clipPath>
				<rect
					class="violett"
					x="14"
					y="12"
					width="292"
					height="48"
					clip-path="url(#{clip('kb')})"
				/>
				<g class="kerzen">
					{#each [30, 40, 50] as x (x)}<rect
							class="kerze"
							{x}
							y="28"
							width="6"
							height="20"
							rx="1.5"
						/><path class="flamme" d="M{x + 3} 20 q3 4 0 7 q-3 -3 0 -7z" />{/each}
				</g>
				<rect class="weiss-zeile" x="70" y="22" width="44" height="4" rx="2" />
				<rect class="weiss-zeile stark" x="70" y="31" width="110" height="10" rx="3" />
				<rect class="weiss-zeile" x="70" y="46" width="90" height="4" rx="2" />
				<rect class="pille-hell" x="236" y="26" width="60" height="18" rx="9" />
				<rect class="linie" x="14" y="60" width="292" height="1" />
				<rect class="suchfeld" x="24" y="68" width="150" height="16" rx="8" />
				<rect class="pille-rand" x="180" y="68" width="40" height="16" rx="8" />
				<rect class="pille-rand" x="226" y="68" width="34" height="16" rx="8" />
				<rect class="brief" x="14" y="92" width="292" height="18" />
				<rect class="ocker" x="24" y="98" width="64" height="6" rx="3" />
				{@render zeile(96, 99, 110, true, 4)}
			</g>
		{:else if form === 'titelblatt'}
			<g class="auf" style="--i:0">
				<rect class="karte" x="14" y="10" width="292" height="178" rx="14" />
				<rect class="leiste-hell" x="15" y="11" width="290" height="24" rx="13" />
				<rect class="pille-rand" x="24" y="15" width="70" height="16" rx="8" />
				<rect class="suchfeld" x="100" y="15" width="110" height="16" rx="8" />
				<rect class="pille-rand" x="216" y="15" width="38" height="16" rx="8" />
				<rect class="violett" x="15" y="36" width="190" height="78" />
				<rect class="weiss-zeile" x="26" y="48" width="70" height="4" rx="2" />
				<rect class="weiss-zeile stark" x="26" y="58" width="120" height="12" rx="3" />
				<rect class="weiss-zeile" x="26" y="76" width="80" height="4" rx="2" />
				<rect class="pille-hell" x="26" y="88" width="100" height="14" rx="7" />
				{#each [150, 162, 174] as x (x)}<rect
						class="kerze"
						{x}
						y="80"
						width="7"
						height="22"
						rx="1.5"
					/><path class="flamme" d="M{x + 3.5} 71 q3.5 4.5 0 8 q-3.5 -3.5 0 -8z" />{/each}
			</g>
			{#each [{ y: 36, t: 'still' }, { y: 62, t: 'offen' }, { y: 88, t: 'gut' }] as k, i (k.y)}
				<g class="auf" style="--i:{i + 1}">
					<rect
						class={k.t === 'offen' ? 'brief-flach' : 'karte-flach'}
						x="205"
						y={k.y}
						width="100"
						height="26"
					/>
					{@render zeile(214, k.y + 6, 40, false, 3)}
					<rect
						class={k.t === 'offen' ? 'ocker' : k.t === 'gut' ? 'gut-stark' : 'zeile-stark'}
						x="214"
						y={k.y + 13}
						width="62"
						height="6"
						rx="3"
					/>
				</g>
			{/each}
		{:else if form === 'kalenderblatt'}
			<g class="auf" style="--i:0">
				<path class="reiter-aktiv" d="M30 34 v-14 a6 6 0 0 1 6 -6 h84 a6 6 0 0 1 6 6 v14 z" />
				<rect class="violett" x="36" y="14" width="84" height="2.5" rx="1" />
				<path class="reiter" d="M130 34 v-12 a6 6 0 0 1 6 -6 h64 a6 6 0 0 1 6 6 v12 z" />
				<path class="reiter" d="M210 34 v-12 a6 6 0 0 1 6 -6 h56 a6 6 0 0 1 6 6 v12 z" />
				{@render zeile(44, 22, 60, true, 4)}
				<rect class="karte" x="14" y="34" width="292" height="154" rx="14" />
				<path class="violett" d="M28 30 h10 v52 l-5 -5 l-5 5 z" />
				<rect class="ocker" x="50" y="48" width="60" height="4" rx="2" />
				<rect class="titel-serif" x="50" y="58" width="130" height="12" rx="2" />
				{@render zeile(50, 76, 100)}
				<rect class="pille-rand" x="214" y="50" width="40" height="16" rx="8" />
				<rect class="pille-rand" x="258" y="50" width="38" height="16" rx="8" />
				<rect class="suchfeld" x="50" y="94" width="150" height="18" rx="9" />
				<rect class="brief" x="208" y="92" width="88" height="22" rx="6" />
				<rect class="ocker" x="214" y="98" width="40" height="4" rx="2" />
				{@render zeile(214, 105, 60, true, 4)}
			</g>
		{:else}
			<g class="auf" style="--i:0">
				<rect class="regal" x="14" y="12" width="292" height="62" rx="8" />
				{#each [{ x: 34, t: 'gruen', h: 40 }, { x: 64, t: 'violett', h: 44 }, { x: 94, t: 'ocker', h: 38 }, { x: 124, t: 'gruen', h: 42 }] as h, i (h.x)}
					<rect class={h.t} x={h.x} y={66 - h.h} width="24" height={h.h} rx="3" />
					<rect class="weiss-zeile" x={h.x + 5} y={66 - h.h + 8} width="14" height="3" rx="1.5" />
					{#if i === 1}<rect class="akzent" x={h.x} y="68" width="24" height="3" rx="1.5" />{/if}
				{/each}
				<rect class="brett" x="14" y="66" width="292" height="8" rx="2" />
			</g>
			<g class="auf" style="--i:1">
				<rect class="violett" x="40" y="84" width="240" height="38" rx="10" />
				<rect class="weiss-zeile stark" x="54" y="94" width="120" height="10" rx="3" />
				<rect class="weiss-zeile" x="54" y="109" width="80" height="4" rx="2" />
			</g>
		{/if}
		{#each [0, 1] as r (r)}
			{@const y =
				(form === 'band'
					? 118
					: form === 'titelblatt'
						? 124
						: form === 'kalenderblatt'
							? 124
							: 132) +
				r * 30}
			<g class="auf" style="--i:{r + 2}">
				<circle class={r ? 'violett' : 'gruen'} cx="32" cy={y + 6} r="5" />
				{@render zeile(44, y + 3, 70, true, 5)}
				<rect class="karte-flach" x="44" y={y + 12} width="252" height="14" rx="4" />
				{#each [0, 1, 2] as k (k)}<circle
						class="platz"
						cx={240 + k * 12}
						cy={y + 19}
						r="4"
					/>{/each}
			</g>
		{/each}
	{:else if schluessel === 'anmeldungen:leitstand'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="karte" x="12" y="12" width="88" height="176" rx="10" />
			{#each [22, 56, 90, 124] as y, i (y)}
				<rect
					class={i === 0 ? 'akzent-hell' : 'karte-flach'}
					x="18"
					{y}
					width="76"
					height="28"
					rx="6"
				/>
				{@render motiv(`ls${i}`, 22, y + 4, 22, 20, 3)}
				{@render zeile(48, y + 8, 40, true, 4)}
				<rect class="linie" x="48" y={y + 18} width="40" height="3" rx="1.5" />
				<rect class="akzent" x="48" y={y + 18} width={36 - i * 7} height="3" rx="1.5" />
			{/each}
		</g>
		<g class="auf" style="--i:1">
			<rect class="karte" x="108" y="12" width="200" height="66" rx="10" />
			{@render motiv('ls-b', 108, 12, 200, 46, 10)}
			<rect class="papier-weiss" x="116" y="40" width="40" height="8" rx="4" />
			<rect class="zeile-stark" x="116" y="62" width="22" height="10" rx="2" />
			<rect class="linie" x="144" y="66" width="150" height="4" rx="2" />
			<rect class="akzent fuell" x="144" y="66" width="100" height="4" rx="2" />
		</g>
		<g class="auf" style="--i:2">
			<rect class="akzent-hell" x="108" y="86" width="70" height="14" rx="7" />
			<rect class="pille-rand" x="182" y="86" width="44" height="14" rx="7" />
			<rect class="karte" x="108" y="106" width="200" height="82" rx="10" />
			{#each [116, 132, 148, 164] as y, i (y)}
				<circle class={i === 3 ? 'ocker' : 'gut-stark'} cx="122" cy={y + 4} r="4" />
				{@render zeile(132, y + 2, 70 - i * 6, true, 4)}
				<rect class="pille-rand" x="250" {y} width="40" height="9" rx="4.5" />
			{/each}
		</g>
	{:else if schluessel === 'anmeldungen:buehne'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<clipPath id={clip('ab')}><rect x="12" y="10" width="296" height="66" rx="12" /></clipPath>
			<g clip-path="url(#{clip('ab')})">
				<rect class="petrol" x="12" y="10" width="296" height="66" />
				{@render motiv('ab-m', 12, 10, 74, 66, 0, 'abend')}
			</g>
			<rect class="weiss-zeile" x="96" y="24" width="60" height="4" rx="2" />
			<rect class="weiss-zeile stark" x="96" y="33" width="110" height="10" rx="3" />
			<rect class="weiss-zeile" x="96" y="49" width="84" height="4" rx="2" />
			<rect class="pille-hell" x="236" y="18" width="62" height="13" rx="6.5" />
			<circle class="ring-grund-s" cx="252" cy="54" r="12" />
			<circle
				class="ring-wert-s fuell-ring"
				cx="252"
				cy="54"
				r="12"
				transform="rotate(-90 252 54)"
			/>
			<rect class="weiss-zeile stark" x="270" y="48" width="28" height="7" rx="2" />
		</g>
		<g class="auf" style="--i:1">
			<rect class="karte" x="12" y="84" width="152" height="104" rx="10" />
			{#each [{ y: 94, n: 2 }, { y: 134, n: 2 }] as g (g.y)}
				{@render zeile(20, g.y, 50, false, 4)}
				<rect class="linie" x="20" y={g.y + 7} width="136" height="1" />
				{#each [0, 1] as r (r)}
					{#each [0, 1] as c (c)}
						<circle class="gut-stark" cx={24 + c * 68} cy={g.y + 16 + r * 12} r="3.5" />
						{@render zeile(32 + c * 68, g.y + 14 + r * 12, 40, true, 4)}
					{/each}
				{/each}
			{/each}
		</g>
		<g class="auf" style="--i:2">
			<rect class="papier" x="172" y="84" width="136" height="104" rx="10" />
			{#each [0, 1, 2] as k (k)}
				<rect
					class={k === 1 ? 'gut' : 'suchfeld'}
					x={180 + k * 42}
					y="94"
					width="36"
					height="34"
					rx="7"
				/>
				<rect
					class={k === 1 ? 'gut-stark' : 'zeile-stark'}
					x={190 + k * 42}
					y="101"
					width="16"
					height="12"
					rx="2"
				/>
				{@render zeile(186 + k * 42, 118, 24, false, 3)}
			{/each}
			{#each [0, 1, 2, 3] as k (k)}
				<rect
					class="karte-flach"
					x={180 + (k % 2) * 62}
					y={136 + Math.floor(k / 2) * 22}
					width="58"
					height="18"
					rx="5"
				/>
				<rect
					class="code-s"
					x={184 + (k % 2) * 62}
					y={140 + Math.floor(k / 2) * 22}
					width="10"
					height="10"
					rx="2"
				/>
				{@render zeile(198 + (k % 2) * 62, 143 + Math.floor(k / 2) * 22, 30, true, 4)}
			{/each}
		</g>
	{:else if schluessel === 'anmeldungen:tagesblatt'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="pille-rand" x="12" y="10" width="120" height="16" rx="8" />
			<rect class="pille-rand" x="250" y="10" width="58" height="16" rx="8" />
			<rect class="papier blatt-schatten" x="12" y="34" width="168" height="156" rx="4" />
			<rect class="ocker" x="22" y="44" width="50" height="4" rx="2" />
			<rect class="titel-serif" x="22" y="52" width="110" height="11" rx="2" />
			<rect class="zeile-stark" x="146" y="50" width="24" height="16" rx="2" />
			<rect class="titel-serif" x="22" y="70" width="148" height="1.5" />
			{#each [80, 94, 108, 122, 136, 150, 164] as y, i (y)}
				{@render zeile(22, y + 2, 40 + (i % 3) * 10, true, 4)}
				{@render zeile(96, y + 2, 30, false, 4)}
				<rect class="gut-stark" x="140" y={y + 2} width="18" height="4" rx="2" />
				<line class="punktiert" x1="22" y1={y + 10} x2="170" y2={y + 10} />
			{/each}
		</g>
		<g class="auf" style="--i:1" transform="rotate(1.2 248 110)">
			<rect class="papier blatt-schatten" x="190" y="38" width="118" height="140" rx="4" />
			<rect
				class="klebe-braun"
				x="226"
				y="31"
				width="46"
				height="12"
				rx="2"
				transform="rotate(-3 249 37)"
			/>
			<rect class="ocker" x="200" y="52" width="46" height="4" rx="2" />
			<rect class="titel-serif" x="200" y="60" width="86" height="9" rx="2" />
			{#each [78, 98, 118] as y, i (y)}
				<rect
					class={i === 1 ? 'gut-stark' : 'zeile-stark'}
					x="200"
					{y}
					width="16"
					height="13"
					rx="2"
				/>
				{@render zeile(222, y + 5, 50, false, 4)}
				<rect class="buch-linie" x="200" y={y + 17} width="98" height="1" />
			{/each}
			{@render zeile(200, 142, 96, true, 4)}
			{@render zeile(200, 152, 80, false, 4)}
		</g>
	{:else if schluessel === 'kinder:kombi' || schluessel === 'kinder:original'}
		{@const kombi = schluessel === 'kinder:kombi'}
		<rect class="grund" width="320" height="200" />
		{#each [0, 1] as k (k)}
			{@const y = 14 + k * 92}
			<g class="auf" style="--i:{k}">
				<rect class="papier blatt-schatten" x="14" {y} width="292" height="82" rx="10" />
				{@render motiv(`ka${k}`, 14, y, 70, 82, 10, k ? 'tag' : 'abend')}
				<circle class={k ? 'kind-rosa' : 'kind-violett'} cx="49" cy={y + 50} r="13" />
				<rect class="papier-weiss" x="31" y={y + 67} width="36" height="8" rx="4" />
				<rect class="titel-serif" x="94" y={y + 10} width="90" height="10" rx="2" />
				<rect class="titel-serif" x="94" y={y + 24} width="140" height="1.5" />
				{#each [0, 1, 2] as f (f)}
					{@render zeile(94 + f * 40, y + 31, 22, false, 3)}
					{@render zeile(94 + f * 40, y + 37, 30, true, 4)}
				{/each}
				{#if kombi}
					{#each [0, 1, 2, 3, 4] as b (b)}
						<circle
							class={b < 3 - k ? 'stern-ocker' : 'stempel-leer'}
							cx={100 + b * 13}
							cy={y + 58}
							r="5"
						/>
					{/each}
					<line class="punktiert" x1="168" y1={y + 50} x2="168" y2={y + 74} />
					{@render zeile(176, y + 54, 50, true, 4)}
					{@render zeile(176, y + 64, 40, false, 4)}
				{:else}
					<rect class="creme" x="94" y={y + 50} width="140" height="20" rx="5" />
					<rect class="ocker" x="100" y={y + 58} width="24" height="4" rx="2" />
					{@render zeile(130, y + 58, 80, true, 4)}
				{/if}
				{#each [0, 1, 2] as st (st)}
					<rect
						class={k === 1 && st === 1 ? 'fehlt' : 'gut'}
						x="244"
						y={y + 10 + st * 21}
						width="54"
						height="17"
						rx="5"
					/>
					<circle
						class={k === 1 && st === 1 ? 'warn-punkt' : 'gut-stark'}
						cx="253"
						cy={y + 18.5 + st * 21}
						r="3.5"
					/>
					{@render zeile(260, y + 16.5 + st * 21, 30, true, 4)}
				{/each}
			</g>
		{/each}
	{:else if schluessel === 'kinder:mappe'}
		<rect class="grund" width="320" height="200" />
		<rect class="hinweis-band auf" style="--i:0" x="14" y="12" width="292" height="16" rx="5" />
		{#each [0, 1] as k (k)}
			{@const x = 14 + k * 102}
			<g class="auf" style="--i:{k + 1}">
				<rect class="karte blatt-schatten" {x} y="36" width="94" height="152" rx="10" />
				<clipPath id={clip(`mk${k}`)}><rect {x} y="36" width="94" height="40" rx="10" /></clipPath>
				<g clip-path="url(#{clip(`mk${k}`)})">
					<rect class={k ? 'kind-rosa' : 'kind-violett'} {x} y="36" width="94" height="40" />
					<path class="welle-s" d="M{x} 66 C {x + 25} 58 {x + 50} 74 {x + 94} 64 V76 H{x}Z" />
				</g>
				<circle class="papier-weiss" cx={x + 18} cy="76" r="11" />
				<rect class="papier-weiss" x={x + 56} y="42" width="32" height="8" rx="4" />
				<rect class="titel-serif" x={x + 8} y="92" width="56" height="7" rx="2" />
				{#each [0, 1, 2] as z (z)}
					<rect
						class={k === 1 && z === 1 ? 'fehlt' : 'karte-flach'}
						x={x + 6}
						y={106 + z * 15}
						width="82"
						height="13"
						rx="4"
					/>
					<circle
						class={k === 1 && z === 1 ? 'warn-punkt' : 'gut-stark'}
						cx={x + 13}
						cy={112.5 + z * 15}
						r="3"
					/>
					{@render zeile(x + 20, 110.5 + z * 15, 40, false, 4)}
				{/each}
				<rect class="suchfeld" x={x + 6} y="154" width="82" height="22" rx="5" />
				<rect class="karte" x={x + 10} y="157" width="14" height="16" rx="3" />
				{@render zeile(x + 28, 162, 48, true, 4)}
			</g>
		{/each}
		<g class="auf" style="--i:3">
			<rect class="neu-rand" x="218" y="36" width="88" height="152" rx="10" />
			<circle class="akzent-hell puls" cx="262" cy="100" r="14" />
			<path class="strich-akzent" d="M262 93 v14 M255 100 h14" />
			{@render zeile(236, 124, 52, true, 5)}
		</g>
	{:else if schluessel === 'kinder:wichtig'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="titel-serif" x="14" y="14" width="96" height="10" rx="2" />
			<rect class="fehlt" x="14" y="32" width="172" height="34" rx="8" />
			<rect class="warn-flaeche" x="20" y="38" width="22" height="22" rx="6" />
			{@render zeile(48, 42, 80, true, 5)}
			{@render zeile(48, 52, 60, false, 4)}
			<rect class="warn-flaeche" x="148" y="42" width="32" height="14" rx="7" />
			<rect class="karte" x="14" y="72" width="172" height="34" rx="8" />
			<rect class="hinweis-band" x="20" y="78" width="22" height="22" rx="6" />
			{@render zeile(48, 82, 90, true, 5)}
			{@render zeile(48, 92, 70, false, 4)}
			<rect class="petrol" x="148" y="82" width="32" height="14" rx="7" />
		</g>
		<g class="auf" style="--i:1">
			<rect class="petrol" x="14" y="114" width="172" height="74" rx="12" />
			<path class="welle-s" d="M90 188 C 120 166 150 176 186 160 V188Z" />
			<path class="zelt-s" d="M150 176 l8 -14 l8 14z" />
			<circle class="mond-s puls" cx="172" cy="130" r="7" />
			<rect class="weiss-zeile" x="24" y="124" width="40" height="4" rx="2" />
			<rect class="creme" x="24" y="136" width="26" height="30" rx="5" />
			<rect class="weiss-zeile stark" x="58" y="142" width="80" height="8" rx="2" />
			<rect class="weiss-zeile" x="58" y="156" width="66" height="4" rx="2" />
		</g>
		<g class="auf" style="--i:2">
			<rect class="titel-serif" x="198" y="14" width="44" height="10" rx="2" />
			{#each [0, 1] as k (k)}
				<rect class="karte" x="198" y={32 + k * 44} width="108" height="38" rx="10" />
				<circle class={k ? 'kind-rosa' : 'kind-violett'} cx="216" cy={51 + k * 44} r="10" />
				{@render zeile(232, 42 + k * 44, 50, true, 5)}
				{@render zeile(232, 51 + k * 44, 40, false, 4)}
				<circle class={k ? 'warn-punkt' : 'gut-stark'} cx="235" cy={61 + k * 44} r="3" />
				{@render zeile(241, 59 + k * 44, 34, false, 4)}
			{/each}
			{@render zeile(198, 128, 100, false, 4)}
			{@render zeile(198, 137, 80, false, 4)}
		</g>
	{:else if schluessel === 'galerie:album'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="petrol" x="14" y="14" width="40" height="14" rx="7" />
			<rect class="pille-rand" x="60" y="14" width="40" height="14" rx="7" />
			<rect class="linie" x="14" y="36" width="292" height="1" />
		</g>
		{#each [0, 1, 2, 3] as a (a)}
			{@const x = 18 + a * 74}
			<g class="auf" style="--i:{a + 1}">
				<rect
					class="creme"
					x={x - 2}
					y="54"
					width="64"
					height="48"
					rx="4"
					transform="rotate(-6 {x + 30} 78)"
				/>
				<rect
					class="papier"
					{x}
					y="54"
					width="64"
					height="48"
					rx="4"
					transform="rotate(4 {x + 32} 78)"
				/>
				<rect class="papier-weiss blatt-schatten" {x} y="52" width="64" height="50" rx="4" />
				{@render motiv(`ga${a}`, x + 4, 56, 56, 42, 2, a % 2 ? 'abend' : 'tag')}
				<rect class="titel-serif" {x} y="112" width="50" height="7" rx="2" />
				{@render zeile(x, 124, 34, false, 4)}
			</g>
		{/each}
	{:else if schluessel === 'galerie:pinnwand'}
		<rect class="kork" width="320" height="200" />
		<rect class="kork-rand" x="3" y="3" width="314" height="194" rx="8" />
		<rect class="papier-weiss auf" style="--i:0" x="18" y="16" width="34" height="9" rx="2" />
		{#each [0, 1, 2, 3] as a (a)}
			{@const x = 22 + a * 72}
			{@const w = a % 2 ? 3 : -3}
			<g class="auf" style="--i:{a + 1}" transform="rotate({w} {x + 28} 100)">
				<rect class="papier-weiss blatt-schatten" {x} y="44" width="58" height="72" rx="1" />
				{@render motiv(`gp${a}`, x + 5, 49, 48, 48, 0, a === 2 ? 'abend' : 'tag')}
				<rect class="strich" x={x + 12} y="104" width="34" height="4" rx="2" />
				<rect class="klebe" x={x + 16} y="39" width="26" height="9" rx="1" />
			</g>
		{/each}
		{#each [0, 1, 2] as a (a)}
			{@const x = 52 + a * 82}
			<g class="auf" style="--i:{a + 5}" transform="rotate({a % 2 ? -2 : 2} {x + 28} 160)">
				<rect class="papier-weiss blatt-schatten" {x} y="130" width="50" height="58" rx="1" />
				{@render motiv(`gq${a}`, x + 4, 134, 42, 38, 0)}
			</g>
		{/each}
	{:else if schluessel === 'spiele:bilder'}
		<rect class="grund" width="320" height="200" />
		<rect class="suchfeld auf" style="--i:0" x="14" y="14" width="292" height="16" rx="8" />
		{#each [0, 1, 2] as k (k)}
			{@const x = 14 + k * 100}
			<g class="auf" style="--i:{k + 1}">
				<rect class="karte" {x} y="40" width="92" height="146" rx="10" />
				{@render motiv(`sb${k}`, x, 40, 92, 44, 10, k === 2 ? 'abend' : 'tag')}
				<circle class="papier-weiss" cx={x + 80} cy="50" r="7" />
				{#if k === 0}<rect class="gelb" {x} y="48" width="36" height="9" rx="4" />{/if}
				<rect class="titel-serif" x={x + 8} y="94" width="60" height="9" rx="2" />
				{@render zeile(x + 8, 110, 74, false, 4)}
				{@render zeile(x + 8, 119, 56, false, 4)}
				{#each [0, 1, 2] as e (e)}
					<circle class="akzent" cx={x + 11 + e * 26} cy="140" r="3" />
					{@render zeile(x + 17 + e * 26, 138, 14, false, 4)}
				{/each}
			</g>
		{/each}
	{:else if schluessel === 'spiele:kartei'}
		<rect class="grund" width="320" height="200" />
		<rect class="suchfeld auf" style="--i:0" x="14" y="14" width="292" height="16" rx="8" />
		{#each [0, 1, 2, 3, 4, 5] as k (k)}
			{@const x = 14 + (k % 3) * 100}
			{@const y = 52 + Math.floor(k / 3) * 74}
			<g class="auf" style="--i:{k + 1}">
				<rect
					class={['reiter-s', ['r-drin', 'r-draus', 'r-abend'][k % 3]]}
					x={x + 8}
					y={y - 8}
					width="30"
					height="9"
					rx="2"
				/>
				<rect class="papier-weiss blatt-schatten" {x} {y} width="92" height="62" rx="3" />
				<rect class="rand-rot" {x} y={y + 22} width="92" height="1" />
				{#each [32, 42, 52] as l (l)}
					<rect class="linie-blau" {x} y={y + l} width="92" height="0.8" />
				{/each}
				<rect class="titel-serif" x={x + 8} y={y + 9} width={40 + (k % 2) * 16} height="8" rx="2" />
				{@render zeile(x + 8, y + 27, 70, false, 3)}
				{@render zeile(x + 8, y + 37, 54, false, 3)}
			</g>
		{/each}
	{:else if schluessel === 'anwesenheit:kreis'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<circle class="ocker" cx="160" cy="100" r="88" opacity="0.35" />
			<circle class="ocker" cx="160" cy="100" r="52" opacity="0.3" />
		</g>
		{#each Array.from({ length: 9 }, (_, i) => i) as i (i)}
			{@const w = -Math.PI / 2 + (i / 9) * Math.PI * 2}
			<g class="auf" style="--i:{i + 1}">
				<rect
					class={i % 3 === 2 ? 'karte' : 'akzent'}
					x={160 + Math.cos(w) * 68 - 22}
					y={100 + Math.sin(w) * 68 - 9}
					width="44"
					height="18"
					rx="9"
				/>
			</g>
		{/each}
	{:else if schluessel === 'anwesenheit:garderobe'}
		<rect class="grund" width="320" height="200" />
		{#each [0, 1] as r (r)}
			<g class="auf" style="--i:{r}">
				<rect class="holz-dunkel" x="10" y={18 + r * 90} width="300" height="9" rx="3" />
			</g>
			{#each [0, 1, 2, 3, 4] as k (k)}
				<g class="auf" style="--i:{r * 5 + k + 1}">
					<rect class="griff-s" x={41 + k * 58} y={27 + r * 90} width="3" height="12" />
					<rect
						class={(r * 5 + k) % 4 === 3 ? 'papier-weiss' : 'warm-s'}
						x={20 + k * 58}
						y={38 + r * 90}
						width="46"
						height="44"
						rx="6"
						transform="rotate({k % 2 ? 2 : -2} {43 + k * 58} {38 + r * 90})"
					/>
				</g>
			{/each}
		{/each}
	{:else if schluessel === 'anwesenheit:feuer'}
		<rect class="nacht-s" width="320" height="200" />
		<circle class="schein-s" cx="160" cy="108" r="78" />
		{#each [[30, 20], [70, 12], [250, 18], [290, 34], [200, 8]] as [x, y], i (i)}
			<circle class="stern-weiss" cx={x} cy={y} r="1.4" />
		{/each}
		<g class="auf" style="--i:0">
			<path
				class="flamme"
				d="M160 80 C 170 96 180 104 175 118 C 172 126 166 130 160 130 C 153 130 146 126 145 118 C 142 106 154 100 155 90 C 157 96 159 98 160 80 Z"
			/>
		</g>
		{#each Array.from({ length: 9 }, (_, i) => i) as i (i)}
			{@const w = -Math.PI / 2 + (i / 9) * Math.PI * 2}
			<g class="auf" style="--i:{i + 1}">
				<ellipse
					class={i % 3 === 2 ? 'kalt-s' : 'glut-s'}
					cx={160 + Math.cos(w) * 92}
					cy={108 + Math.sin(w) * 72}
					rx="18"
					ry="11"
				/>
			</g>
		{/each}
	{:else if schluessel === 'gruppenkinder:zeilen'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="karte" x="12" y="14" width="178" height="172" rx="10" />
		</g>
		{#each [0, 1, 2, 3, 4] as z (z)}
			<g class="auf" style="--i:{z + 1}">
				<rect
					class={z === 1 ? 'akzent-hell' : 'karte-flach'}
					x="18"
					y={20 + z * 32}
					width="166"
					height="28"
					rx="7"
				/>
				<circle class="petrol" cx="32" cy={34 + z * 32} r="8" />
				{@render zeile(46, 30 + z * 32, 70, true, 5)}
				{@render zeile(46, 39 + z * 32, 50, false, 3)}
				<circle class="ring-grund-s" cx="170" cy={34 + z * 32} r="7" />
			</g>
		{/each}
		<g class="auf" style="--i:6">
			<rect class="karte" x="198" y="14" width="110" height="172" rx="10" />
			<circle class="petrol" cx="224" cy="40" r="14" />
			{@render zeile(244, 34, 50, true, 6)}
			{#each [0, 1, 2] as f (f)}<rect
					class="creme"
					x={206 + f * 34}
					y="64"
					width="30"
					height="24"
					rx="5"
				/>{/each}
			{#each Array.from({ length: 12 }, (_, i) => i) as p (p)}<circle
					class={p % 4 === 3 ? 'fehlt' : 'gut'}
					cx={212 + (p % 6) * 15}
					cy={104 + Math.floor(p / 6) * 14}
					r="4.5"
				/>{/each}
		</g>
	{:else if schluessel === 'gruppenkinder:steckbriefe'}
		<rect class="grund" width="320" height="200" />
		{#each Array.from({ length: 6 }, (_, i) => i) as k (k)}
			{@const x = 14 + (k % 3) * 100}
			{@const y = 14 + Math.floor(k / 3) * 90}
			<g class="auf" style="--i:{k}">
				<rect class="karte" {x} {y} width="92" height="82" rx="10" />
				<path
					class="akzent-hell"
					d="M{x} {y + 10} a10 10 0 0 1 10 -10 h72 a10 10 0 0 1 10 10 v18 h-92 Z"
				/>
				<circle class="petrol" cx={x + 18} cy={y + 20} r="10" />
				<circle class="ring-grund-s" cx={x + 76} cy={y + 20} r="8" />
				{@render zeile(x + 8, y + 44, 56, true, 7)}
				{@render zeile(x + 8, y + 56, 40, false, 4)}
				{#if k % 2 === 0}<rect
						class="warn-flaeche"
						x={x + 8}
						y={y + 64}
						width="34"
						height="9"
						rx="3"
					/>{/if}
			</g>
		{/each}
	{:else if schluessel === 'gruppenkinder:jahrgang'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="karte" x="12" y="10" width="296" height="180" rx="10" />
		</g>
		{#each [[0, 2], [1, 3]] as [gr, n] (gr)}
			{@const y0 = 18 + gr * 86}
			<g class="auf" style="--i:{gr * 4 + 1}">
				{@render zeile(24, y0 + 4, 80, true, 6)}
				<rect class="ocker" x="24" y={y0 + 13} width="272" height="2" />
			</g>
			{#each Array.from({ length: n }, (_, i) => i) as z (z)}
				<g class="auf" style="--i:{gr * 4 + z + 2}">
					<circle class="petrol" cx="36" cy={y0 + 28 + z * 20} r="7" />
					{@render zeile(50, y0 + 25 + z * 20, 100, true, 5)}
					<circle class="ring-grund-s" cx="284" cy={y0 + 28 + z * 20} r="6" />
				</g>
			{/each}
		{/each}
	{:else if schluessel === 'abzeichen:werkbank'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="karte" x="12" y="14" width="170" height="172" rx="10" />
		</g>
		{#each Array.from({ length: 12 }, (_, i) => i) as p (p)}
			<g class="auf" style="--i:{(p % 6) + 1}">
				<circle
					class={['gut-stark', 'ocker', 'kind-rosa', 'kind-violett'][p % 4]}
					cx={38 + (p % 4) * 40}
					cy={44 + Math.floor(p / 4) * 46}
					r={p === 1 ? 17 : 14}
				/>
				{#if p === 1}<circle class="jetzt-rand" cx="78" cy="44" r="20" />{/if}
			</g>
		{/each}
		<g class="auf" style="--i:7">
			<rect class="karte" x="190" y="14" width="118" height="172" rx="10" />
			<circle class="ocker" cx="249" cy="44" r="18" />
			{#each [0, 1, 2, 3, 4] as z (z)}
				<rect
					class={z < 3 ? 'akzent' : 'karte-flach'}
					x="200"
					y={72 + z * 18}
					width="12"
					height="12"
					rx="3"
				/>
				{@render zeile(218, 76 + z * 18, 60, false, 4)}
			{/each}
			<rect class="petrol" x="200" y="164" width="98" height="14" rx="7" />
		</g>
	{:else if schluessel === 'abzeichen:tafel'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="karte" x="12" y="12" width="296" height="176" rx="10" />
			{#each [0, 1, 2, 3, 4] as c (c)}
				<circle
					class={['gut-stark', 'ocker', 'kind-rosa', 'kind-violett', 'petrol'][c]}
					cx={120 + c * 40}
					cy="34"
					r="11"
				/>
			{/each}
		</g>
		{#each [0, 1, 2, 3, 4] as r (r)}
			<g class="auf" style="--i:{r + 1}">
				{@render zeile(24, 64 + r * 26, 60, true, 6)}
				{#each [0, 1, 2, 3, 4] as c (c)}
					<circle
						class={(r + c * 2) % 3 === 0 ? 'akzent' : 'kalt-hell-s'}
						cx={120 + c * 40}
						cy={67 + r * 26}
						r="8"
					/>
				{/each}
			</g>
		{/each}
	{:else if schluessel === 'fundbuero:zettel'}
		<rect class="holz" width="320" height="200" />
		<rect class="kork" x="10" y="10" width="300" height="180" rx="3" />
		<g class="auf" style="--i:0">
			<rect class="papier" x="110" y="18" width="100" height="24" />
			<rect class="titel-serif" x="124" y="25" width="72" height="6" rx="3" />
			<circle class="pin" cx="116" cy="23" r="3" />
		</g>
		{#each [0, 1, 2, 3] as k (k)}
			{@const x = 22 + k * 72}
			<g class="auf" style="--i:{k + 1}" transform="rotate({[-3, 2, -1.5, 2.5][k]} {x + 30} 60)">
				<rect class="papier" {x} y="52" width="60" height="118" />
				<rect class="titel-serif" x={x + 12} y="62" width="36" height="5" rx="2.5" />
				<rect class="creme" x={x + 8} y="72" width="44" height="40" />
				<rect
					class={['akzent', 'gut-stark', 'kind-rosa', 'gelb'][k]}
					x={x + 22}
					y="78"
					width="16"
					height="28"
					rx="4"
				/>
				<rect class="rand-rot" x={x + 14} y="118" width="32" height="4" rx="2" />
				{#each [0, 1, 2, 3] as st (st)}
					{#if !(k === 1 && st === 1)}
						<rect class="buch-linie" x={x + 4 + st * 13} y="136" width="1" height="30" />
					{/if}
				{/each}
				{#if k === 3}<rect class="klebe" x={x + 16} y="46" width="28" height="9" />{:else}<circle
						class="pin"
						cx={x + 30}
						cy="54"
						r="4"
					/>{/if}
			</g>
		{/each}
	{:else if schluessel === 'fundbuero:regal'}
		<rect class="grund" width="320" height="200" />
		<rect class="holz-dunkel" x="14" y="12" width="292" height="176" rx="4" />
		<rect class="holz" x="10" y="10" width="300" height="10" rx="3" />
		{#each [0, 1] as r (r)}
			<rect class="holz" x="20" y={92 + r * 80} width="280" height="8" />
			{#each [0, 1, 2, 3] as k (k)}
				{@const x = 34 + k * 68}
				<g class="auf" style="--i:{r * 4 + k}">
					<rect class="titel-serif" x={x + 6} y={28 + r * 80} width="30" height="8" rx="1" />
					<rect
						class={[
							'akzent',
							'gut-stark',
							'kind-rosa',
							'gelb',
							'ocker',
							'kind-violett',
							'akzent',
							'gut-stark'
						][r * 4 + k]}
						x={x + 12}
						y={50 + r * 80}
						width="18"
						height="42"
						rx="5"
					/>
					<rect class="papier" x={x + 2} y={96 + r * 80} width="38" height="12" rx="1" />
				</g>
			{/each}
		{/each}
	{:else if schluessel === 'fundbuero:schaufenster'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="petrol" x="120" y="8" width="80" height="22" rx="4" />
			<rect class="ocker" x="134" y="15" width="52" height="7" rx="3.5" />
			{#each Array.from({ length: 10 }, (_, i) => i) as m (m)}
				<rect class={m % 2 ? 'creme' : 'pin'} x={10 + m * 30} y="30" width="30" height="18" />
				<circle class={m % 2 ? 'creme' : 'pin'} cx={25 + m * 30} cy="48" r="15" />
			{/each}
		</g>
		<rect class="petrol" x="14" y="56" width="292" height="130" />
		<rect class="linie-blau" x="22" y="64" width="276" height="114" />
		{#each [0, 1, 2, 3] as k (k)}
			{@const x = 40 + k * 66}
			<g class="auf" style="--i:{k + 1}">
				<rect
					class={['akzent', 'gut-stark', 'kind-rosa', 'gelb'][k]}
					x={x + 10}
					y="86"
					width="20"
					height="40"
					rx="5"
				/>
				<ellipse class="gut" cx={x + 20} cy="130" rx="24" ry="7" />
				<rect class="papier" {x} y="140" width="40" height="18" rx="2" />
				<rect
					class="papier"
					x={x + 26}
					y="92"
					width="22"
					height="9"
					rx="2"
					transform="rotate(8 {x + 26} 92)"
				/>
			</g>
		{/each}
		<rect class="brett" x="8" y="186" width="304" height="8" rx="2" />
	{:else if schluessel === 'fundbuero:leine'}
		<rect class="holz" width="320" height="200" />
		<path d="M10 40 Q85 66 160 40 T310 40" stroke-width="3" fill="none" stroke="#866235" />
		{#each [0, 1, 2, 3] as k (k)}
			{@const x = 30 + k * 72}
			<g class="auf" style="--i:{k}">
				<rect class="holz-dunkel" x={x + 22} y="38" width="6" height="18" rx="2" />
				<rect
					class={['akzent', 'gut-stark', 'kind-rosa', 'gelb'][k]}
					x={x + 13}
					y="56"
					width="24"
					height="50"
					rx="6"
				/>
				<rect class="papier" {x} y="118" width="50" height="58" rx="10" />
				<rect class="titel-serif" x={x + 8} y="134" width="34" height="5" rx="2.5" />
				<rect class="rand-rot" x={x + 8} y="146" width="22" height="5" rx="1" />
			</g>
		{/each}
	{:else if schluessel === 'archiv:zeitstrahl'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			{#each ['akzent', 'kind-rosa', 'ocker', 'gut-stark', 'kind-violett'] as ton, k (ton)}
				<rect class="karte" x={14 + k * 60} y="12" width="54" height="16" rx="8" />
				<circle class={ton} cx={23 + k * 60} cy="20" r="5" />
			{/each}
		</g>
		<rect class="linie" x="58" y="36" width="3" height="158" />
		<rect class="karte" x="40" y="40" width="70" height="16" rx="8" />
		{@render zeile(48, 45, 54, true, 6)}
		{#each [0, 1, 2, 3] as z (z)}
			{@const y = 64 + z * 33}
			<g class="auf" style="--i:{z + 1}">
				<rect class="zeile-stark" x="22" y={y + 6} width="18" height="9" rx="2" />
				<circle
					class={['akzent', 'kind-violett', 'gut-stark', 'kind-rosa'][z]}
					cx="59.5"
					cy={y + 12}
					r="9"
				/>
				<rect class="karte" x="78" {y} width="226" height="26" rx="7" />
				{@render zeile(88, y + 6, 30, false, 4)}
				{@render zeile(88, y + 14, 110, true, 5)}
			</g>
		{/each}
	{:else if schluessel === 'archiv:jahrbuch'}
		<rect class="grund" width="320" height="200" />
		<rect class="petrol" x="16" y="14" width="262" height="176" rx="8" />
		<g class="auf" style="--i:0">
			<rect class="papier" x="24" y="22" width="123" height="156" />
			<rect class="papier" x="147" y="22" width="123" height="156" />
			<rect class="falz" x="145" y="22" width="4" height="156" />
			<rect class="pin" x="232" y="18" width="7" height="176" />
		</g>
		{#each ['akzent', 'kind-rosa', 'ocker', 'gut-stark', 'kind-violett'] as ton, k (ton)}
			<rect class={ton} x="278" y={28 + k * 22} width={k === 0 ? 28 : 22} height="18" rx="4" />
		{/each}
		{#each [0, 1] as s (s)}
			<g class="auf" style="--i:{s + 1}">
				<rect class="titel-serif" x={34 + s * 123} y="32" width="60" height="7" rx="2" />
				{#each [0, 1, 2] as z (z)}
					<rect
						class="titel-serif"
						x={34 + s * 123}
						y={52 + z * 24}
						width="10"
						height="10"
						rx="1"
					/>
					{@render zeile(50 + s * 123, 52 + z * 24, 70, true, 4)}
					{@render zeile(50 + s * 123, 60 + z * 24, 46, false, 3)}
				{/each}
				{#if s === 0}<rect
						class="foto"
						x="40"
						y="128"
						width="56"
						height="40"
						transform="rotate(-3 68 148)"
					/>{/if}
			</g>
		{/each}
	{:else if schluessel === 'archiv:kartei'}
		<rect class="grund" width="320" height="200" />
		<rect class="holz-dunkel" x="14" y="14" width="292" height="176" rx="8" />
		<g class="auf" style="--i:0">
			{#each ['akzent', 'kind-rosa', 'ocker', 'gut-stark', 'kind-violett'] as ton, k (ton)}
				<rect
					class={k === 0 ? 'papier' : 'reiter'}
					x={26 + k * 48}
					y={22 + k * 1.5}
					width="44"
					height="16"
					rx="4"
				/>
				<rect class={ton} x={26 + k * 48} y={22 + k * 1.5} width="44" height="3" />
			{/each}
		</g>
		<g class="auf" style="--i:1">
			<rect class="papier" x="22" y="36" width="276" height="112" rx="3" />
			<rect class="rand-rot" x="70" y="36" width="1.5" height="112" />
			{#each [0, 1, 2, 3, 4, 5] as z (z)}
				<rect class="linie-blau" x="22" y={56 + z * 15} width="276" height="1.5" />
				{@render zeile(30, 47 + z * 15, 30, false, 4)}
				{@render zeile(78, 46 + z * 15, 90 + (z % 3) * 30, true, 5)}
			{/each}
		</g>
		<rect class="holz" x="10" y="152" width="300" height="38" rx="4" />
		<rect class="ocker" x="138" y="160" width="44" height="12" rx="2" />
		<rect class="holz-dunkel" x="146" y="178" width="28" height="7" rx="3.5" />
	{:else if schluessel === 'archiv:reiter'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="karte" x="14" y="14" width="250" height="20" rx="10" />
			<rect class="petrol" x="17" y="17" width="48" height="14" rx="7" />
			{#each [0, 1, 2, 3] as r (r)}{@render zeile(76 + r * 46, 22, 30, false, 4)}{/each}
		</g>
		{#each [0, 1, 2, 3] as z (z)}
			<g class="auf" style="--i:{z + 1}">
				<rect class="karte" x="14" y={46 + z * 36} width="292" height="30" rx="8" />
				<rect class="creme" x="22" y={51 + z * 36} width="20" height="20" rx="4" />
				{@render zeile(50, 55 + z * 36, 110, true, 5)}
				{@render zeile(50, 64 + z * 36, 70, false, 4)}
			</g>
		{/each}
	{:else if schluessel === 'archiv:schrank'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="holz-dunkel" x="14" y="14" width="86" height="172" rx="6" />
			{#each [0, 1, 2, 3, 4] as d (d)}
				<rect
					class={d === 1 ? 'papier' : 'holz'}
					x="20"
					y={20 + d * 33}
					width="74"
					height="28"
					rx="3"
				/>
				<rect class="papier-weiss" x="36" y={24 + d * 33} width="42" height="9" rx="2" />
				<rect class="griff-s" x="45" y={38 + d * 33} width="24" height="3" rx="1.5" />
			{/each}
		</g>
		{#each [0, 1, 2, 3] as z (z)}
			<g class="auf" style="--i:{z + 1}">
				<rect class="karte" x="110" y={14 + z * 44} width="196" height="38" rx="8" />
				<rect class="creme" x="118" y={21 + z * 44} width="24" height="24" rx="5" />
				{@render zeile(150, 25 + z * 44, 100, true, 5)}
				{@render zeile(150, 35 + z * 44, 60, false, 4)}
			</g>
		{/each}
	{:else if schluessel === 'archiv:kacheln'}
		<rect class="grund" width="320" height="200" />
		{#each ['petrol', 'kind-rosa', 'ocker', 'gut-stark', 'kind-violett'] as ton, k (ton)}
			{@const x = 14 + (k % 3) * 100}
			{@const y = 14 + Math.floor(k / 3) * 44}
			<g class="auf" style="--i:{k}">
				<rect class={k === 0 ? 'akzent-hell' : 'karte'} {x} {y} width="92" height="36" rx="9" />
				<rect class={ton} x={x + 6} y={y + 7} width="22" height="22" rx="6" />
				{@render zeile(x + 34, y + 11, 40, true, 5)}
				{@render zeile(x + 34, y + 21, 50, false, 3)}
			</g>
		{/each}
		{#each [0, 1, 2] as z (z)}
			<g class="auf" style="--i:{z + 5}">
				<rect class="karte" x="14" y={110 + z * 28} width="292" height="22" rx="6" />
				{@render zeile(24, 119 + z * 28, 120, true, 4)}
			</g>
		{/each}
	{:else if schluessel === 'startseite:karte'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			{@render zeile(18, 16, 110, true, 9)}
			<rect class="platz" x="18" y="36" width="176" height="112" rx="14" />
			<rect class="akzent" x="30" y="48" width="34" height="40" rx="6" />
			<rect class="papier-weiss" x="76" y="52" width="96" height="9" rx="4.5" />
			<rect class="papier-weiss" x="76" y="68" width="64" height="6" rx="3" />
		</g>
		<g class="auf" style="--i:1">
			<rect class="akzent-hell" x="204" y="36" width="100" height="72" rx="12" />
			{@render zeile(214, 50, 60, true, 6)}
			{@render zeile(214, 62, 70, false, 4)}
		</g>
		<g class="auf" style="--i:2">
			<rect class="karte" x="204" y="116" width="100" height="32" rx="10" />
			<rect class="gelb" x="214" y="128" width="8" height="8" rx="4" />
			{@render zeile(228, 129, 60, true, 5)}
		</g>
		<g class="auf" style="--i:3">
			<rect class="karte" x="18" y="160" width="286" height="28" rx="8" />
			{@render zeile(28, 171, 120, false, 5)}
		</g>
	{:else if schluessel === 'startseite:wochenband'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="karte" x="14" y="14" width="292" height="172" rx="14" />
			{#each Array.from({ length: 14 }, (_, i) => i) as t (t)}
				<rect
					class={t === 5 ? 'akzent' : t >= 7 ? 'creme' : 'akzent-hell'}
					x={24 + t * 19.5}
					y="26"
					width="16"
					height="26"
					rx="4"
				/>
			{/each}
			<rect class="jetzt-rand" fill="none" x="24" y="26" width="16" height="26" rx="4" />
			<rect class="ocker" x="160" y="58" width="134" height="8" rx="4" />
		</g>
		<g class="auf" style="--i:1">
			<rect class="platz" x="24" y="76" width="146" height="98" rx="10" />
			<rect class="gelb" x="34" y="88" width="50" height="5" rx="2.5" />
			<rect class="papier-weiss" x="34" y="100" width="110" height="10" rx="5" />
			<rect class="papier-weiss" x="34" y="118" width="76" height="6" rx="3" />
		</g>
		{#each [0, 1, 2] as z (z)}
			<g class="auf" style="--i:{z + 2}">
				<rect
					class={z === 2 ? 'warn-flaeche' : 'karte'}
					x="180"
					y={76 + z * 34}
					width="116"
					height="28"
					rx="7"
				/>
				{@render zeile(190, 85 + z * 34, 70, true, 5)}
				{@render zeile(190, 94 + z * 34, 50, false, 3)}
			</g>
		{/each}
	{:else if schluessel === 'startseite:kalenderblatt'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="karte" x="14" y="24" width="186" height="140" rx="14" />
			<rect class="creme" x="30" y="44" width="62" height="78" rx="6" transform="rotate(4 61 83)" />
			<rect class="karte" x="30" y="44" width="62" height="78" rx="6" />
			<rect class="akzent" x="30" y="44" width="62" height="16" rx="6" />
			<rect class="zeile-stark" x="46" y="72" width="30" height="26" rx="4" />
			<rect class="gelb" x="104" y="50" width="44" height="10" rx="5" />
			{@render zeile(104, 70, 84, true, 9)}
			{@render zeile(104, 88, 60, false, 5)}
		</g>
		<g class="auf" style="--i:1">
			<rect class="karte" x="210" y="24" width="96" height="58" rx="12" />
			<rect class="papier" x="220" y="34" width="30" height="38" rx="4" />
			<rect class="ocker" x="220" y="34" width="30" height="8" rx="3" />
			{@render zeile(258, 44, 40, true, 5)}
			{@render zeile(258, 56, 34, false, 4)}
		</g>
		<g class="auf" style="--i:2">
			<rect
				class="papier"
				x="210"
				y="94"
				width="96"
				height="70"
				rx="4"
				transform="rotate(-1.5 258 129)"
			/>
			<circle class="warn-punkt" cx="258" cy="96" r="5" />
			<rect class="warn-flaeche" x="218" y="114" width="80" height="16" rx="5" />
			{@render zeile(222, 140, 70, false, 5)}
		</g>
	{:else if schluessel === 'startseite:fahrplan'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="karte" x="14" y="14" width="180" height="172" rx="14" />
			<rect class="linie" x="47" y="34" width="2" height="136" />
		</g>
		{#each [0, 1, 2] as z (z)}
			{@const y = [30, 66, 128][z]}
			<g class="auf" style="--i:{z + 1}">
				<circle
					class={z === 0 ? 'warn-punkt' : z === 1 ? 'akzent' : 'ocker'}
					cx="48"
					{y}
					r={z === 1 ? 7 : 5}
				/>
				<rect
					class={z === 0 ? 'warn-flaeche' : z === 1 ? 'platz' : 'karte'}
					x="62"
					y={y - 10}
					width="120"
					height={z === 1 ? 50 : 26}
					rx="7"
				/>
				{#if z === 1}
					<rect class="papier-weiss" x="72" y={y + 2} width="88" height="8" rx="4" />
					<rect class="papier-weiss" x="72" y={y + 18} width="56" height="5" rx="2.5" />
				{:else}
					{@render zeile(72, y - 2, 80, true, 5)}
				{/if}
			</g>
		{/each}
		<g class="auf" style="--i:4">
			<rect class="karte" x="204" y="14" width="102" height="96" rx="12" />
			<rect class="platz" x="204" y="14" width="102" height="44" rx="12" />
			{@render zeile(214, 72, 70, true, 6)}
			{@render zeile(214, 86, 50, false, 4)}
			<rect class="karte" x="204" y="118" width="102" height="30" rx="10" />
			{@render zeile(214, 130, 60, true, 5)}
		</g>
	{:else if schluessel === 'aktionen:ticket'}
		<rect class="grund" width="320" height="200" />
		{#each [18, 108] as y, i (y)}
			<g class="auf" style="--i:{i}">
				<rect class="karte" x="18" {y} width="284" height="76" rx="12" />
				{@render motiv(`t${i}`, 18, y, 92, 76, 12, i ? 'abend' : 'tag')}
				{@render zeile(122, y + 14, 80, true, 8)}
				{@render zeile(122, y + 30, 90)}
				{@render zeile(122, y + 40, 70)}
				<rect class="gut" x="122" y={y + 54} width="54" height="11" rx="5.5" />
				<line class="perfo" x1="232" y1={y + 8} x2="232" y2={y + 68} />
				<circle class="grund" cx="232" cy={y} r="7" />
				<circle class="grund" cx="232" cy={y + 76} r="7" />
				<rect class="ocker" x="248" y={y + 16} width="38" height="5" rx="2.5" />
				<rect class="zeile-stark" x="252" y={y + 28} width="30" height="20" rx="4" />
				{@render zeile(250, y + 54, 34, false, 4)}
			</g>
		{/each}
	{:else if schluessel === 'aktionen:buehne'}
		<rect class="grund" width="320" height="200" />
		<g class="auf blass" style="--i:1">
			<rect class="karte" x="262" y="16" width="120" height="176" rx="16" />
			{@render motiv('a2', 262, 16, 120, 70, 16, 'abend')}
		</g>
		<g class="auf" style="--i:0">
			<rect class="karte" x="62" y="8" width="190" height="186" rx="18" />
			{@render motiv('a1', 62, 8, 190, 86, 18)}
			<rect class="papier-weiss" x="206" y="16" width="38" height="12" rx="6" />
			<g class="blatt">
				<rect class="karte" x="76" y="70" width="40" height="44" rx="7" />
				<path class="zweit" d="M76 77 a7 7 0 0 1 7 -7 h26 a7 7 0 0 1 7 7 v5 h-40 Z" />
				<rect class="zeile-stark" x="86" y="88" width="20" height="10" rx="2" />
				{@render zeile(88, 103, 16, false, 3)}
			</g>
			{@render zeile(76, 124, 120, true, 10)}
			{@render zeile(76, 142, 150)}
			{@render zeile(76, 152, 110)}
			<rect class="linie" x="76" y="166" width="160" height="4" rx="2" />
			<rect class="akzent fuell" x="76" y="166" width="104" height="4" rx="2" />
			<circle class="akzent-hell" cx="230" cy="182" r="8" />
		</g>
	{:else if schluessel === 'aktionen:heft'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="karte" x="72" y="6" width="176" height="190" rx="16" />
			<rect class="buch-rand" x="79" y="13" width="162" height="176" rx="11" />
			<clipPath id={clip('bogen')}>
				<path d="M92 92 V62 a68 44 0 0 1 136 0 V92 Z" />
			</clipPath>
			<g clip-path="url(#{clip('bogen')})">
				{@render motiv('h1', 92, 18, 136, 74, 0)}
			</g>
			<path class="bogen-rand" d="M92 92 V62 a68 44 0 0 1 136 0 V92 Z" />
			<rect class="ocker" x="124" y="102" width="72" height="5" rx="2.5" />
			{@render zeile(110, 114, 100, true, 9)}
			<g class="stern">
				<rect class="buch-linie" x="118" y="133" width="30" height="1" />
				<path class="zweit" d="M160 128 l2 4 4 1.5 -4 1.5 -2 4 -2 -4 -4 -1.5 4 -1.5 z" />
				<rect class="buch-linie" x="172" y="133" width="30" height="1" />
			</g>
			{@render zeile(112, 146, 96)}
			{@render zeile(124, 156, 72)}
			<rect class="gut" x="120" y="168" width="80" height="12" rx="6" />
		</g>
	{:else if schluessel === 'pass:karte'}
		<rect class="fruehling" width="80" height="200" />
		<rect class="sommer" x="80" width="80" height="200" />
		<rect class="herbst" x="160" width="80" height="200" />
		<rect class="winter" x="240" width="80" height="200" />
		<path class="weg" d="M14 170 C 60 120, 70 60, 120 70 S 170 160, 210 130 S 250 40, 300 34" />
		<path
			class="weg-schritte"
			d="M14 170 C 60 120, 70 60, 120 70 S 170 160, 210 130 S 250 40, 300 34"
		/>
		{#each [{ x: 52, y: 118, t: 'gruen' }, { x: 120, y: 70, t: 'ocker' }, { x: 196, y: 140, t: 'herbst-dunkel' }, { x: 262, y: 56, t: 'akzent' }] as a, i (a.x)}
			<g class="auf" style="--i:{i}">
				<circle class="papier" cx={a.x} cy={a.y} r="15" />
				<circle class={a.t} cx={a.x} cy={a.y} r="11" />
				<path
					class="stern-weiss"
					d="M{a.x} {a.y -
						6} l1.8 3.8 4.2 .6 -3 2.9 .7 4.1 -3.7 -2 -3.7 2 .7 -4.1 -3 -2.9 4.2 -.6 z"
				/>
			</g>
		{/each}
		<circle class="schnee s1" cx="268" cy="120" r="2.5" />
		<circle class="schnee s2" cx="292" cy="150" r="2" />
		<circle class="schnee s3" cx="252" cy="170" r="2.2" />
		<path class="blatt-herbst b1" d="M178 40 q6 -6 12 0 q-6 6 -12 0 z" />
		<path class="blatt-herbst b2" d="M214 70 q6 -6 12 0 q-6 6 -12 0 z" />
		<circle class="sonne" cx="122" cy="26" r="9" />
	{:else if schluessel === 'pass:heft'}
		<!-- Pass-Rework 12.12.: aufgeklapptes Heft unter der Lampe, Steckbrief links. -->
		<rect fill="#3a2717" width="320" height="200" />
		<ellipse fill="#ffc778" opacity="0.32" cx="70" cy="0" rx="190" ry="120" />
		<g class="auf" style="--i:0">
			<rect fill="#0b4a50" x="22" y="18" width="276" height="168" rx="8" />
			<rect fill="#f6efdf" x="28" y="18" width="130" height="168" rx="4" />
			<rect fill="#fbf6ea" x="160" y="18" width="134" height="168" rx="4" />
			<rect fill="#e2d4b4" x="158" y="18" width="2" height="168" />
			{@render zeile(40, 30, 70, true, 7)}
			<rect fill="#fffaf0" stroke="#e2d4b4" x="40" y="48" width="106" height="44" rx="5" />
			<rect fill="#fff" x="46" y="53" width="26" height="32" transform="rotate(-4 59 69)" />
			<rect fill="#6a3d9a" x="49" y="56" width="20" height="21" transform="rotate(-4 59 69)" />
			{@render zeile(80, 58, 52)}
			{@render zeile(80, 68, 40)}
			{@render zeile(80, 78, 46)}
			{@render zeile(40, 104, 96)}
			{@render zeile(40, 114, 80)}
			<circle
				fill="none"
				stroke="#2f4f8f"
				stroke-width="2"
				opacity="0.7"
				cx="128"
				cy="160"
				r="15"
			/>
		</g>
		{#each [{ x: 190, y: 56, t: 'gruen' }, { x: 228, y: 56, t: 'ocker' }, { x: 266, y: 56, t: 'akzent' }, { x: 190, y: 116, t: 'akzent' }, { x: 228, y: 116, t: 'gruen' }, { x: 266, y: 116, t: 'leer' }] as st, i (i)}
			<g class="auf stempel" style="--i:{i + 1}">
				<circle class="stempel-{st.t}" cx={st.x} cy={st.y} r="14" />
				{#if st.t !== 'leer'}<circle class="stern-{st.t}" cx={st.x} cy={st.y} r="9" />{/if}
				<rect
					fill="none"
					stroke="#2f4f8f"
					stroke-width="1.2"
					x={st.x - 11}
					y={st.y + 22}
					width="22"
					height="7"
					rx="1.5"
					opacity={st.t === 'leer' ? 0.3 : 0.8}
				/>
			</g>
		{/each}
		<rect fill="#d35400" x="294" y="36" width="12" height="16" rx="2" />
		<rect fill="#2f7d4f" x="294" y="56" width="10" height="16" rx="2" />
	{:else if schluessel === 'pass:tuch'}
		<!-- Aufnähertuch: Filzbanner an zwei Stangen in der Landschaft -->
		<rect fill="#cfe6ee" width="320" height="200" />
		<path fill="#a9cdb8" d="M0 120 C60 100 120 116 180 104 S280 96 320 108 V200 H0Z" />
		<path fill="#8fbf86" d="M0 160 C70 146 150 162 220 150 S300 146 320 152 V200 H0Z" />
		<rect fill="#6b4724" x="52" y="26" width="6" height="160" rx="2" />
		<rect fill="#6b4724" x="262" y="26" width="6" height="160" rx="2" />
		<circle fill="#8c6034" cx="55" cy="25" r="5" /><circle fill="#8c6034" cx="265" cy="25" r="5" />
		<path fill="none" stroke="#c9ad7c" stroke-width="2" d="M58 32 Q160 44 262 32" />
		<g class="auf" style="--i:0">
			<path
				fill="#8a2c27"
				d="M66 38 H254 V146 L242 158 230 146 218 158 206 146 194 158 182 146 170 158 158 146 146 158 134 146 122 158 110 146 98 158 86 146 74 158 66 146Z"
			/>
			<rect
				fill="none"
				stroke="#f1e2bf"
				stroke-opacity="0.55"
				stroke-dasharray="3 2"
				x="72"
				y="44"
				width="176"
				height="96"
			/>
			<rect fill="#f1e2bf" x="132" y="50" width="56" height="7" rx="2" />
		</g>
		{#each [92, 132, 172, 212] as x, i (x)}
			<g class="auf" style="--i:{i + 1}">
				<circle class={['gruen', 'ocker', 'akzent', 'stempel-leer'][i]} cx={x} cy="88" r="12" />
				<circle fill="none" stroke="#f1e2bf" stroke-dasharray="2 2" cx={x} cy="88" r="15" />
				<rect
					fill={i === 3 ? 'none' : '#f3e6c8'}
					stroke="#f1e2bf"
					stroke-opacity="0.6"
					x={x - 14}
					y="112"
					width="28"
					height="12"
					rx="2"
				/>
			</g>
		{/each}
	{:else if schluessel === 'pass:album'}
		<!-- Fotoalbum: Leinendeckel, dunkle Seite, Fotos mit Fotoecken -->
		<rect fill="#cfe6ee" width="320" height="200" />
		<path fill="#a9cdb8" d="M0 150 C80 136 160 150 240 140 S300 138 320 142 V200 H0Z" />
		<rect fill="#20474b" x="20" y="18" width="280" height="166" rx="8" />
		<rect fill="#2a2926" x="40" y="26" width="252" height="150" rx="4" />
		{#each [44, 74, 104, 134, 164] as y (y)}
			<rect fill="#bdbdbd" x="24" {y} width="22" height="5" rx="2.5" />
		{/each}
		<rect fill="#f1e2bf" opacity="0.8" x="190" y="22" width="34" height="9" />
		<rect fill="#f4efe4" x="54" y="40" width="80" height="7" rx="3" />
		{#each [{ x: 56, g: ['#fde3b8', '#d9823b'], r: -2 }, { x: 116, g: ['#e6f0f7', '#f4f8fb'], r: 1.5 }, { x: 176, g: ['#eef8e9', '#9ad18a'], r: -1 }, { x: 236, g: ['#d7f0fb', '#8cc874'], r: 2 }] as k, i (i)}
			<g class="auf" style="--i:{i}" transform="rotate({k.r} {k.x + 22} 100)">
				<rect fill="#fbfaf6" x={k.x} y="64" width="46" height="38" />
				<rect fill={k.g[0]} x={k.x + 3} y="67" width="40" height="32" />
				<path fill={k.g[1]} d="M{k.x + 3} 90 q10 -8 20 -2 t20 -2 V99 H{k.x + 3}Z" />
				<circle class={['gruen', 'ocker', 'akzent', 'zweit'][i]} cx={k.x + 42} cy="100" r="8" />
				<rect fill="#f4efe4" x={k.x + 2} y="112" width="30" height="5" rx="2" />
				<rect fill="#c9c1b0" opacity="0.7" x={k.x + 2} y="121" width="22" height="3" rx="1.5" />
			</g>
		{/each}
	{:else if schluessel === 'pass:reisepass'}
		<!-- Reisepass: Personalseite links, Stempel rechts -->
		<rect fill="#cfe6ee" width="320" height="200" />
		<rect fill="#6e1f2a" x="22" y="20" width="276" height="164" rx="10" />
		<rect fill="#f3efe3" x="28" y="26" width="116" height="152" rx="5" />
		<rect fill="#f3efe3" x="146" y="26" width="146" height="152" rx="5" />
		<rect fill="#d5dde2" x="38" y="56" width="36" height="44" rx="3" />
		<circle fill="#c58f0f" cx="56" cy="92" r="14" />
		<rect fill="#6e1f2a" x="38" y="38" width="78" height="8" rx="3" />
		{@render zeile(82, 60, 46, true, 5)}
		{@render zeile(82, 72, 38)}
		{@render zeile(82, 82, 42)}
		<rect fill="#3a4452" opacity="0.5" x="38" y="160" width="96" height="3" rx="1.5" />
		<rect fill="#3a4452" opacity="0.5" x="38" y="167" width="96" height="3" rx="1.5" />
		{#each [{ x: 180, y: 70, c: '#1f4e9c', r: -10 }, { x: 240, y: 66, c: '#b0302b', r: 8 }, { x: 186, y: 132, c: '#2f6b3a', r: 6 }, { x: 250, y: 134, c: '#5b3a8e', r: -6 }] as st, i (i)}
			<g class="auf" style="--i:{i}" transform="rotate({st.r} {st.x} {st.y})">
				<circle fill="none" stroke={st.c} stroke-width="2.5" cx={st.x} cy={st.y} r="22" />
				<circle fill="none" stroke={st.c} stroke-width="1" cx={st.x} cy={st.y} r="18" />
				<circle fill={st.c} opacity="0.75" cx={st.x} cy={st.y - 3} r="7" />
				<rect fill={st.c} x={st.x - 12} y={st.y + 8} width="24" height="3" rx="1.5" />
			</g>
		{/each}
	{:else if schluessel === 'pass:sternbild'}
		<!-- Sternenhimmel: Sternkarte über der nächtlichen Landschaft, verschiebbar -->
		<rect fill="#0d1a3a" width="320" height="200" />
		<radialGradient id="skizze-nebel" cx="0.4" cy="0.4" r="0.6">
			<stop offset="0" stop-color="#3b5aa8" stop-opacity="0.35" />
			<stop offset="1" stop-color="#3b5aa8" stop-opacity="0" />
		</radialGradient>
		<rect fill="url(#skizze-nebel)" width="320" height="200" />
		{#each [[18, 20], [60, 14], [104, 30], [150, 12], [204, 24], [262, 16], [298, 40], [36, 70], [286, 92], [120, 96], [178, 104], [12, 120]] as [x, y] (`${x}-${y}`)}
			<circle fill="#eaf0ff" opacity="0.55" cx={x} cy={y} r="1" />
		{/each}
		<circle fill="#f1e2b0" cx="292" cy="22" r="8" />
		<!-- zwei Sternbilder: Zelt und Laterne, eines gewählt -->
		<polyline
			fill="none"
			stroke="#f4cf6a"
			stroke-opacity="0.75"
			stroke-width="1.4"
			points="44,120 64,88 84,56 104,88 124,120 104,120 84,92 64,120 44,120"
		/>
		{#each [[44, 120], [64, 88], [84, 56], [104, 88], [124, 120], [104, 120]] as [x, y], i (i)}
			<g class="auf" style="--i:{i}">
				<circle fill="#fff3c4" opacity="0.28" cx={x} cy={y} r="9" />
				<circle class={['gruen', 'ocker', 'akzent', 'zweit'][i % 4]} cx={x} cy={y} r="5" />
			</g>
		{/each}
		<polyline
			fill="none"
			stroke="#f4cf6a"
			stroke-opacity="0.4"
			stroke-width="1"
			points="172,46 196,48 196,62 182,74 186,100 210,100 214,74 196,62"
		/>
		{#each [[172, 46], [196, 48], [196, 62], [182, 74], [186, 100], [210, 100]] as [x, y] (`${x}-${y}`)}
			<circle fill="#fff8e0" cx={x} cy={y} r="2" />
		{/each}
		<rect fill="#f4cf6a" opacity="0.8" x="62" y="132" width="44" height="5" rx="2.5" />
		<!-- Zoomknöpfe -->
		<rect fill="#091228" opacity="0.8" x="282" y="96" width="24" height="54" rx="7" />
		<path
			stroke="#eef2ff"
			stroke-width="2"
			stroke-linecap="round"
			d="M289 110h10M294 105v10M289 136h10"
		/>
		<!-- Landschaft bei Nacht -->
		<path fill="#162a4a" d="M0 162 C70 146 140 158 210 148 S290 146 320 152 V200 H0Z" />
		<path fill="#0f1f3a" d="M0 178 C90 168 170 180 250 172 S300 170 320 174 V200 H0Z" />
		<circle fill="#f4b860" opacity="0.8" cx="232" cy="176" r="3" />
	{:else if schluessel === 'pass:sternbild-schlicht'}
		<!-- Sternenhimmel schlicht: ein Sternbild im Fenster -->
		<rect fill="#cfe6ee" width="320" height="200" />
		<rect fill="#14254d" x="20" y="16" width="280" height="170" rx="14" />
		{#each [[40, 30], [70, 50], [110, 26], [150, 40], [196, 22], [236, 46], [270, 30], [60, 90], [250, 96], [130, 110]] as [x, y] (`${x}-${y}`)}
			<circle fill="#eaf0ff" opacity="0.6" cx={x} cy={y} r="1.2" />
		{/each}
		<circle fill="#f1e2b0" cx="270" cy="38" r="10" />
		<rect fill="#ffffff" x="34" y="30" width="96" height="8" rx="3" />
		<polyline
			fill="none"
			stroke="#f4cf6a"
			stroke-opacity="0.7"
			stroke-width="1.5"
			points="62,80 122,70 182,86 242,74 222,128 160,136 96,124"
		/>
		{#each [[62, 80], [122, 70], [182, 86], [242, 74], [222, 128], [160, 136], [96, 124]] as [x, y], i (i)}
			<g class="auf" style="--i:{i}">
				<circle fill="#fff3c4" opacity="0.25" cx={x} cy={y} r="11" />
				<circle class={['gruen', 'ocker', 'akzent', 'zweit'][i % 4]} cx={x} cy={y} r="6" />
			</g>
		{/each}
		<path
			fill="#0d1d36"
			d="M20 166 C90 150 170 162 240 152 S290 150 300 156 V172 Q300 186 286 186 H34 Q20 186 20 172Z"
		/>
	{:else if schluessel === 'pass:rucksack'}
		<!-- Lager-Rucksack: Stoffklappe, Riemen, Aufnäher vorne -->
		<rect fill="#cfe6ee" width="320" height="200" />
		<path fill="#8fbf86" d="M0 150 C80 138 160 150 240 142 S300 140 320 144 V200 H0Z" />
		<rect fill="#44593a" x="76" y="70" width="22" height="100" rx="10" />
		<rect fill="#44593a" x="222" y="70" width="22" height="100" rx="10" />
		<path fill="none" stroke="#44593a" stroke-width="7" d="M144 26 q16 -16 32 0" />
		<path
			fill="#5e7a4a"
			d="M92 70 Q92 24 160 24 Q228 24 228 70 V172 Q228 182 218 182 H102 Q92 182 92 172Z"
		/>
		<path
			fill="#3f5634"
			d="M92 70 Q92 24 160 24 Q228 24 228 70 V78 Q228 90 214 90 H106 Q92 90 92 78Z"
		/>
		<rect fill="#f4ead2" x="128" y="44" width="64" height="22" rx="4" />
		<rect fill="#8a5a2e" x="108" y="56" width="10" height="46" rx="2" />
		<rect fill="#8a5a2e" x="202" y="56" width="10" height="46" rx="2" />
		{#each [124, 160, 196] as x, i (x)}
			<g class="auf" style="--i:{i}">
				<circle class={['gruen', 'ocker', 'akzent'][i]} cx={x} cy="122" r="12" />
				<rect fill="#f4ead2" x={x - 13} y="140" width="26" height="8" rx="1" />
			</g>
		{/each}
		<rect fill="#d06c32" x="104" y="176" width="112" height="16" rx="8" />
	{:else if schluessel === 'recht:dokument'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="akzent" x="24" y="40" width="3" height="16" rx="1.5" />
			{#each [0, 1, 2, 3, 4, 5, 6] as k (k)}{@render zeile(
					32,
					44 + k * 18,
					50 - (k % 3) * 9,
					k === 0
				)}{/each}
		</g>
		<g class="auf" style="--i:1">
			<rect class="papier" x="100" y="22" width="196" height="164" rx="6" />
			<rect class="akzent" x="100" y="22" width="196" height="4" rx="2" />
			{@render zeile(114, 38, 60)}
			<rect class="karte" x="246" y="33" width="36" height="12" rx="6" />
			<rect class="hinweis-band" x="114" y="54" width="168" height="14" rx="4" />
		</g>
		<g class="auf" style="--i:2">
			{#each [0, 1, 2] as k (k)}
				<rect class="akzent" x="114" y={82 + k * 34} width="7" height="7" rx="2" />
				{@render zeile(128, 82 + k * 34, 100, true)}
				{@render zeile(128, 93 + k * 34, 150)}
				{@render zeile(128, 102 + k * 34, 120)}
			{/each}
		</g>
	{:else if schluessel === 'recht:aktenblatt'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="karte" x="22" y="34" width="66" height="140" rx="6" />
			{#each [0, 1, 2, 3, 4, 5] as k (k)}{@render zeile(32, 48 + k * 18, 44 - (k % 3) * 8)}{/each}
		</g>
		<g class="auf" style="--i:1">
			<rect class="papier-weiss" x="112" y="30" width="180" height="156" />
			<rect class="gut-stark" x="106" y="22" width="180" height="156" rx="2" opacity="0.12" />
			<rect class="papier" x="104" y="20" width="180" height="156" />
			<rect class="akzent" x="104" y="20" width="5" height="156" />
			<circle class="stempel-leer" cx="128" cy="40" r="10" />
			<rect class="titel-serif" x="146" y="36" width="80" height="7" rx="3.5" />
			<rect class="warn-flaeche" x="236" y="33" width="36" height="12" rx="3" />
			<rect class="hinweis-band" x="120" y="58" width="150" height="16" rx="4" />
		</g>
		<g class="auf" style="--i:2">
			{#each [0, 1, 2] as k (k)}
				<rect class="akzent" x="120" y={86 + k * 28} width="6" height="8" rx="2" />
				{@render zeile(134, 86 + k * 28, 90, true)}
				{@render zeile(134, 96 + k * 28, 130)}
			{/each}
		</g>
	{:else if schluessel === 'recht:schaukasten'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<path class="holz-dunkel" d="M40 34 L160 14 L280 34 Z" />
			<rect class="holz" x="40" y="34" width="240" height="78" rx="4" />
			<rect class="kork" x="48" y="42" width="224" height="62" />
		</g>
		{#each [0, 1, 2] as k (k)}
			{@const x = 60 + k * 70}
			<g class="auf" style="--i:{k + 1}">
				<rect class="papier" {x} y="50" width="60" height="46" />
				<rect class={['akzent', 'gut-stark', 'ocker'][k]} {x} y="50" width="60" height="9" />
				<circle class="pin" cx={x + 30} cy="50" r="3" />
				{@render zeile(x + 8, 68, 40, k === 1)}
				{@render zeile(x + 8, 78, 30)}
			</g>
		{/each}
		<g class="auf" style="--i:4">
			<rect class="papier" x="40" y="124" width="240" height="62" rx="4" />
			<rect class="gut-stark" x="40" y="124" width="240" height="8" rx="4" />
			{@render zeile(56, 142, 120, true)}
			{@render zeile(56, 154, 200)}
			{@render zeile(56, 166, 170)}
		</g>
	{:else if schluessel === 'recht:kurz'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="warn-flaeche" x="50" y="20" width="220" height="22" rx="5" />
			{@render zeile(62, 28, 120)}
		</g>
		<g class="auf" style="--i:1">
			<rect class="papier" x="50" y="52" width="220" height="134" rx="8" />
			<rect class="akzent" x="50" y="52" width="220" height="4" rx="2" />
		</g>
		{#each [0, 1, 2, 3] as k (k)}
			<g class="auf" style="--i:{k + 2}">
				{#if k > 0}<rect class="linie" x="50" y={60 + k * 31} width="220" height="1" />{/if}
				<rect class="akzent-hell" x="62" y={68 + k * 31} width="16" height="16" rx="4" />
				{@render zeile(88, 70 + k * 31, 90, true)}
				{@render zeile(88, 80 + k * 31, 130)}
				<path class="strich" d="M250 {74 + k * 31} l5 5 l5 -5" fill="none" />
			</g>
		{/each}
	{:else if schluessel === 'recht:schlicht'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="akzent" x="60" y="24" width="200" height="4" rx="2" />
			<rect class="hinweis-band" x="60" y="38" width="200" height="18" rx="4" />
		</g>
		{#each [0, 1, 2] as k (k)}
			<g class="auf" style="--i:{k + 1}">
				{@render zeile(60, 70 + k * 42, 110, true, 7)}
				{@render zeile(60, 84 + k * 42, 200)}
				{@render zeile(60, 94 + k * 42, 170)}
			</g>
		{/each}
	{:else if schluessel === 'feedback:briefkasten'}
		<rect class="creme" width="320" height="200" />
		<g class="auf" style="--i:0">
			<path
				class="petrol"
				d="M34 70 Q34 26 80 24 Q126 26 126 70 V170 a8 8 0 0 1 -8 8 H42 a8 8 0 0 1 -8 -8 Z"
			/>
			<rect class="gelb" x="46" y="62" width="68" height="12" rx="3" />
			<rect class="papier-weiss" x="52" y="96" width="56" height="22" rx="2" />
			<circle class="gelb" cx="80" cy="160" r="5" />
		</g>
		{#each [0, 1, 2] as k (k)}
			<g class="auf" style="--i:{k + 1}" transform="rotate({[-1, 0, 0.8][k]} 220 {56 + k * 48})">
				<rect class="papier" x="146" y={34 + k * 48} width="150" height="40" />
				{#if k === 1}<rect
						class="rand-rot"
						x="146"
						y={34 + k * 48}
						width="150"
						height="40"
						fill="none"
						stroke-width="3"
					/>{/if}
				{@render zeile(158, 46 + k * 48, 70, true, 6)}
				{@render zeile(158, 58 + k * 48, 90)}
				<rect
					class={['akzent', 'rand-rot', 'ocker'][k]}
					x="270"
					y={40 + k * 48}
					width="18"
					height="22"
				/>
				<circle class="stempel-leer" cx="258" cy={58 + k * 48} r="9" />
			</g>
		{/each}
	{:else if schluessel === 'feedback:schreibtisch'}
		<rect class="holz" width="320" height="200" />
		{#each [0, 1, 2] as k (k)}
			{@const x = 24 + k * 96}
			<g class="auf" style="--i:{k}" transform="rotate({[-2, 1, -0.6][k]} {x + 40} 100)">
				<rect class="papier" {x} y="34" width="84" height="120" />
				{#if k === 1}<rect class="rand-rot" {x} y="34" width="84" height="5" />{/if}
				{@render zeile(x + 10, 50, 50, true, 6)}
				{#each [0, 1, 2] as l (l)}<rect
						class="linie-blau"
						x={x + 10}
						y={72 + l * 16}
						width="64"
						height="1"
					/>{/each}
				<rect
					class={k === 1 ? 'rand-rot' : 'petrol'}
					x={x + 10}
					y="132"
					width="44"
					height="12"
					rx="6"
				/>
			</g>
		{/each}
		<g class="auf" style="--i:3" transform="rotate(-7 250 178)">
			<rect class="gelb" x="196" y="174" width="96" height="8" />
			<polygon class="creme" points="186,178 196,174 196,182" />
		</g>
	{:else if schluessel === 'feedback:gespraech'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="karte" x="60" y="16" width="200" height="172" rx="10" />
			<rect class="petrol" x="60" y="16" width="200" height="22" rx="10" />
			<circle class="akzent" cx="80" cy="60" r="8" />
			<rect class="papier-weiss" x="94" y="50" width="110" height="22" rx="10" />
		</g>
		{#each [0, 1, 2] as k (k)}
			<g class="auf" style="--i:{k + 1}">
				<rect
					class={k === 1 ? 'rand-rot' : 'akzent'}
					x={150 - k * 10}
					y={82 + k * 26}
					width={100 + k * 10}
					height="20"
					rx="10"
				/>
				{@render zeile(162 - k * 10, 89 + k * 26, 50)}
			</g>
		{/each}
		<g class="auf" style="--i:4">
			<circle class="akzent" cx="80" cy="170" r="8" />
			<rect class="papier-weiss" x="94" y="160" width="130" height="20" rx="10" />
		</g>
	{:else if schluessel === 'feedback:karten'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0"
			><rect class="hinweis-band" x="24" y="40" width="200" height="18" rx="4" /></g
		>
		{#each [0, 1, 2] as k (k)}
			{@const x = 24 + k * 94}
			<g class="auf" style="--i:{k + 1}">
				<rect class="karte" {x} y="72" width="84" height="60" rx="8" />
				<rect class="akzent-hell" x={x + 10} y="82" width="20" height="20" rx="5" />
				{@render zeile(x + 10, 110, 56, true)}
				{@render zeile(x + 10, 120, 40)}
			</g>
		{/each}
	{:else if schluessel === 'profil:ausweis'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="papier" x="20" y="40" width="160" height="104" rx="10" />
			<rect class="petrol" x="20" y="40" width="160" height="22" rx="10" />
			<rect class="petrol" x="20" y="52" width="160" height="10" />
			<rect class="gelb" x="152" y="45" width="18" height="13" rx="3" />
			<rect class="akzent" x="32" y="72" width="34" height="46" rx="4" />
			{@render zeile(76, 74, 80, true, 8)}
			{@render zeile(76, 92, 50)}
			{@render zeile(76, 104, 90)}
			<rect class="linie" x="20" y="128" width="160" height="1" />
		</g>
		<g class="auf" style="--i:1">
			<rect class="karte" x="196" y="40" width="108" height="120" rx="10" />
			{#each [0, 1, 2] as k (k)}
				<rect class="papier-weiss" x="206" y={60 + k * 30} width="88" height="24" rx="6" />
				<rect
					class={['kind-violett', 'kind-rosa', 'gut-stark'][k]}
					x="206"
					y={60 + k * 30}
					width="3"
					height="24"
				/>
				<circle
					class={['kind-violett', 'kind-rosa', 'gut-stark'][k]}
					cx="222"
					cy={72 + k * 30}
					r="6"
				/>
				{@render zeile(234, 70 + k * 30, 44)}
			{/each}
		</g>
	{:else if schluessel === 'profil:tuerschild'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="holz-dunkel" x="24" y="24" width="112" height="160" rx="6" />
			<rect class="gelb" x="38" y="44" width="84" height="22" rx="3" />
			<rect class="papier" x="38" y="76" width="84" height="46" rx="5" />
			{@render zeile(46, 86, 50)}
			{@render zeile(46, 100, 64)}
			<rect class="gelb" x="104" y="150" width="22" height="6" rx="3" />
		</g>
		<g class="auf" style="--i:1">
			<rect class="holz" x="152" y="40" width="152" height="120" rx="6" />
			{#each [0, 1, 2] as k (k)}
				{@const x = 164 + k * 46}
				<circle class="gelb" cx={x + 18} cy="66" r="4" />
				<rect class="papier" {x} y="76" width="36" height="44" rx="6" />
				<rect
					class={['kind-violett', 'kind-rosa', 'gut-stark'][k]}
					{x}
					y="76"
					width="36"
					height="5"
					rx="2"
				/>
				<circle class={['kind-violett', 'kind-rosa', 'gut-stark'][k]} cx={x + 18} cy="98" r="7" />
			{/each}
		</g>
	{:else if schluessel === 'profil:steckbrief'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="papier" x="24" y="24" width="272" height="156" rx="4" />
			{#each Array.from({ length: 13 }, (_, i) => i) as i (i)}<rect
					class="linie-blau"
					x="24"
					y={30 + i * 12}
					width="272"
					height="0.6"
					opacity="0.5"
				/>{/each}
			<rect class="perfo" x="157" y="24" width="6" height="156" />
		</g>
		<g class="auf" style="--i:1" transform="rotate(3 124 60)">
			<rect class="papier-weiss" x="102" y="36" width="44" height="52" />
			<rect class="akzent" x="106" y="40" width="36" height="36" />
			<rect class="klebe" x="112" y="30" width="24" height="8" />
		</g>
		<g class="auf" style="--i:2">
			{@render zeile(38, 44, 50, true, 8)}
			{#each [0, 1, 2] as k (k)}<rect
					class="punktiert"
					x="38"
					y={112 + k * 20}
					width="110"
					height="1"
				/>{@render zeile(38, 104 + k * 20, 70)}{/each}
		</g>
		{#each [0, 1, 2] as k (k)}
			<g class="auf" style="--i:{k + 3}">
				<rect class="papier-weiss" x="176" y={56 + k * 34} width="104" height="26" rx="10" />
				<circle
					class={['kind-violett', 'kind-rosa', 'gut-stark'][k]}
					cx="192"
					cy={69 + k * 34}
					r="7"
				/>
				{@render zeile(206, 67 + k * 34, 52)}
			</g>
		{/each}
	{:else if schluessel === 'profil:karten'}
		<rect class="grund" width="320" height="200" />
		<g class="auf" style="--i:0">
			<rect class="karte" x="22" y="50" width="134" height="96" rx="10" />
			<circle class="akzent" cx="50" cy="80" r="16" />
			{@render zeile(76, 72, 64, true, 7)}
			{@render zeile(76, 90, 50)}
			{@render zeile(76, 104, 60)}
		</g>
		<g class="auf" style="--i:1">
			<rect class="karte" x="166" y="50" width="134" height="96" rx="10" />
			{@render zeile(180, 64, 50, true, 7)}
			{#each [0, 1] as k (k)}
				<circle class={['kind-violett', 'kind-rosa'][k]} cx="188" cy={92 + k * 24} r="7" />
				{@render zeile(202, 90 + k * 24, 70)}
			{/each}
		</g>
	{:else}
		<rect class="grund ersatz" width="320" height="200" />
		{@render zeile(40, 60, 240, true, 12)}
		{@render zeile(40, 84, 200)}
		{@render zeile(40, 96, 160)}
	{/if}
</svg>

<style>
	.skizze {
		display: block;
		width: 100%;
		height: 100%;
	}
	/* Farben: aus den Theme-Werten, damit die Skizze zum Rest passt. */
	.grund {
		fill: var(--hintergrund, #f4f1ea);
	}
	.karte {
		fill: var(--flaeche);
		stroke: var(--farbe-linie);
		stroke-width: 1;
	}
	.jetzt-rand {
		stroke: var(--akzent);
		stroke-width: 2;
	}
	.linie {
		fill: var(--farbe-linie);
	}
	.zeile {
		fill: color-mix(in srgb, var(--text-leise) 30%, transparent);
	}
	.zeile-stark {
		fill: color-mix(in srgb, var(--text) 72%, transparent);
	}
	.akzent {
		fill: var(--akzent);
	}
	.akzent-hell {
		fill: var(--akzent-hell);
	}
	.zweit {
		fill: var(--zweit-akzent, var(--farbe-ocker));
	}
	.ocker {
		fill: var(--farbe-ocker);
	}
	.gruen {
		fill: var(--liturgie-gruen);
	}
	.violett {
		fill: var(--liturgie-violett);
	}
	.jetzt {
		stroke: var(--akzent);
		stroke-width: 3;
	}
	.gut {
		fill: color-mix(in srgb, var(--erfolg) 22%, var(--flaeche));
	}
	.fehlt {
		fill: color-mix(in srgb, var(--warnung) 22%, var(--flaeche));
	}
	.platz {
		fill: var(--navigation);
	}
	.offen {
		fill: none;
		stroke: var(--hinweis-text);
		stroke-width: 1.6;
		stroke-dasharray: 3 2;
	}
	.punkt {
		fill: var(--flaeche);
		stroke: var(--farbe-linie);
		stroke-width: 2;
	}
	.punkt-neu {
		fill: var(--akzent);
	}
	.brief {
		fill: var(--hinweis-flaeche, #fbeedd);
		stroke: color-mix(in srgb, var(--farbe-ocker) 50%, transparent);
	}
	.hervor {
		fill: var(--akzent-hell);
		stroke: color-mix(in srgb, var(--akzent) 35%, transparent);
	}
	.papier {
		fill: #fffdf8;
		stroke: #e3d6bd;
	}
	.papier-weiss {
		fill: rgba(255, 255, 255, 0.9);
	}
	.creme {
		fill: #fdfaf3;
	}
	.buch-rand {
		fill: none;
		stroke: #e3d6bd;
	}
	.buch-linie {
		fill: #e3d6bd;
	}
	.falz {
		fill: #e3d6bd;
	}
	.titel-serif {
		fill: #2b3a3c;
	}
	.punktiert {
		stroke: #d9c9a8;
		stroke-dasharray: 1.5 3;
	}
	.strich {
		fill: none;
		stroke: var(--farbe-ocker);
		stroke-width: 1.5;
	}
	.strich-akzent {
		fill: none;
		stroke: var(--akzent);
		stroke-width: 1.8;
		stroke-linecap: round;
	}
	.perfo {
		stroke: #d9c9a8;
		stroke-width: 1.5;
		stroke-dasharray: 3 3;
	}
	.weiss-zeile {
		fill: rgba(255, 255, 255, 0.7);
	}
	.weiss-zeile.stark {
		fill: #fff;
	}
	.kerze {
		fill: #f3ead8;
	}
	.flamme {
		fill: #f7c948;
	}
	.pille-hell {
		fill: rgba(255, 255, 255, 0.22);
	}
	.pille-rand {
		fill: var(--flaeche);
		stroke: var(--farbe-linie);
	}
	.suchfeld {
		fill: color-mix(in srgb, var(--flaeche-zart) 60%, var(--flaeche));
		stroke: var(--farbe-linie);
	}
	.leiste-hell {
		fill: color-mix(in srgb, var(--flaeche-zart) 55%, var(--flaeche));
	}
	.karte-flach {
		fill: var(--flaeche);
		stroke: var(--farbe-linie);
		stroke-width: 0.8;
	}
	.brief-flach {
		fill: var(--hinweis-flaeche, #fbeedd);
	}
	.gut-stark {
		fill: var(--erfolg);
	}
	.reiter {
		fill: color-mix(in srgb, var(--flaeche-zart) 70%, var(--flaeche));
		stroke: var(--farbe-linie);
	}
	.reiter-aktiv {
		fill: var(--flaeche);
		stroke: var(--farbe-linie);
	}
	.regal {
		fill: #efe4cf;
	}
	.brett {
		fill: #b98d58;
	}
	.kalt-hell-s {
		fill: none;
		stroke: #c9d6d5;
		stroke-width: 1.5;
		stroke-dasharray: 3 2;
	}
	.warm-s {
		fill: #c8611c;
	}
	.nacht-s {
		fill: #133246;
	}
	.schein-s {
		fill: #fda046;
		opacity: 0.3;
	}
	.glut-s {
		fill: #e9873a;
	}
	.kalt-s {
		fill: #2b4656;
		stroke: #4d6a78;
		stroke-dasharray: 3 2;
	}
	.holz {
		fill: #c9a26b;
	}
	.holz-dunkel {
		fill: #7c5f36;
	}
	.griff-s {
		fill: #8f877a;
	}
	.reiter-s.r-drin {
		fill: #8a6a2f;
	}
	.reiter-s.r-draus {
		fill: #3b7a3f;
	}
	.reiter-s.r-abend {
		fill: #2c3d63;
	}
	.rand-rot {
		fill: #e7a3a0;
	}
	.linie-blau {
		fill: #dfe8ee;
	}
	.kind-violett {
		fill: #6b3fa0;
	}
	.kind-rosa {
		fill: #a3285e;
	}
	.warn-punkt {
		fill: var(--warnung);
	}
	.warn-flaeche {
		fill: var(--warnung);
	}
	.hinweis-band {
		fill: var(--hinweis-flaeche);
	}
	.welle-s {
		fill: rgba(255, 255, 255, 0.16);
	}
	.neu-rand {
		fill: rgba(255, 255, 255, 0.5);
		stroke: #c4d6d4;
		stroke-width: 1.5;
		stroke-dasharray: 5 4;
	}
	.zelt-s {
		fill: #f6c453;
	}
	.mond-s {
		fill: #f2e6c9;
	}
	.petrol {
		fill: #0e5359;
	}
	.ring-grund-s {
		fill: none;
		stroke: rgba(255, 255, 255, 0.25);
		stroke-width: 5;
	}
	.ring-wert-s {
		fill: none;
		stroke: #f4c97a;
		stroke-width: 5;
		stroke-linecap: round;
		stroke-dasharray: 54 76;
	}
	.code-s {
		fill: #f1e7d2;
	}
	.klebe-braun {
		fill: rgba(161, 125, 73, 0.32);
	}
	.blatt-schatten {
		filter: drop-shadow(0 6px 8px rgba(21, 40, 42, 0.12));
	}
	.himmel {
		fill: #cfe7ea;
	}
	.himmel-abend {
		fill: #f6d7b6;
	}
	.sonne {
		fill: #f7c948;
	}
	.huegel1 {
		fill: #93c28e;
	}
	.huegel2 {
		fill: #5d9c6c;
	}
	.kork {
		fill: #d6b689;
	}
	.kork-rand {
		fill: none;
		stroke: #a8814f;
		stroke-width: 6;
	}
	.gelb {
		fill: #fbe9a6;
	}
	.foto {
		fill: #fff;
	}
	.klebe {
		fill: rgba(253, 198, 56, 0.6);
	}
	.pin {
		fill: #d9534f;
	}
	.bogen-rand {
		fill: none;
		stroke: var(--farbe-ocker-hell, #ecd9a8);
		stroke-width: 3;
	}
	.blass {
		opacity: 0.55;
	}
	.fruehling {
		fill: #e3f1dc;
	}
	.sommer {
		fill: #fbf1cf;
	}
	.herbst {
		fill: #f8e0c8;
	}
	.winter {
		fill: #e6eef5;
	}
	.herbst-dunkel {
		fill: #d9773a;
	}
	.weg {
		fill: none;
		stroke: #fff;
		stroke-width: 9;
		stroke-linecap: round;
	}
	.weg-schritte {
		fill: none;
		stroke: #b79a6c;
		stroke-width: 2.5;
		stroke-dasharray: 2 7;
		stroke-linecap: round;
	}
	.stern-weiss {
		fill: #fff;
	}
	.schnee {
		fill: #fff;
		stroke: #c9d8e4;
	}
	.blatt-herbst {
		fill: #d9773a;
	}
	.umschlag {
		fill: var(--navigation);
	}
	.stempel-leer {
		fill: none;
		stroke: #d9c9a8;
		stroke-width: 1.5;
		stroke-dasharray: 4 3;
	}
	.stempel-gruen,
	.stempel-ocker,
	.stempel-akzent {
		fill: none;
		stroke-width: 2.5;
	}
	.stempel-gruen,
	.stempel-innen-gruen {
		stroke: var(--liturgie-gruen);
	}
	.stempel-ocker,
	.stempel-innen-ocker {
		stroke: var(--farbe-ocker);
	}
	.stempel-akzent,
	.stempel-innen-akzent {
		stroke: var(--akzent);
	}
	.stempel-innen-gruen,
	.stempel-innen-ocker,
	.stempel-innen-akzent {
		fill: none;
		stroke-width: 1;
		stroke-dasharray: 2 2;
	}
	.stern-gruen {
		fill: var(--liturgie-gruen);
	}
	.stern-ocker {
		fill: var(--farbe-ocker);
	}
	.stern-akzent {
		fill: var(--akzent);
	}

	/* Bewegung nur auf der großen Bühne, nie auf Klickzielen. */
	@media (prefers-reduced-motion: no-preference) {
		.lebt .auf {
			animation: auftauchen 0.55s cubic-bezier(0.2, 0.8, 0.2, 1) both;
			animation-delay: calc(var(--i, 0) * 0.09s + 0.05s);
		}
		.lebt .puls {
			animation: puls 2.2s ease-in-out infinite;
			transform-box: fill-box;
			transform-origin: center;
		}
		.lebt .weg-schritte {
			animation: wandern 3.5s linear infinite;
		}
		.lebt .schnee {
			animation: rieseln 5s linear infinite;
		}
		.lebt .s2 {
			animation-delay: -1.6s;
		}
		.lebt .s3 {
			animation-delay: -3.2s;
		}
		.lebt .blatt-herbst {
			animation: wehen 4s ease-in-out infinite;
			transform-box: fill-box;
			transform-origin: center;
		}
		.lebt .b2 {
			animation-delay: -2s;
		}
		.lebt .flamme {
			animation: flackern 1.6s ease-in-out infinite;
			transform-box: fill-box;
			transform-origin: center bottom;
		}
		.lebt .band {
			animation: schwingen 4s ease-in-out infinite;
			transform-origin: 268px 10px;
		}
		.lebt .fuell {
			animation: fuellen 1.4s 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both;
			transform-box: fill-box;
			transform-origin: left center;
		}
		.lebt .fuell-ring {
			animation: ring 1.4s 0.3s cubic-bezier(0.2, 0.8, 0.2, 1) both;
		}
		.lebt .stempel {
			animation: stempeln 0.5s cubic-bezier(0.3, 1.6, 0.5, 1) both;
			animation-delay: calc(var(--i, 0) * 0.14s + 0.1s);
			transform-box: fill-box;
			transform-origin: center;
		}
	}
	@keyframes auftauchen {
		from {
			opacity: 0;
			translate: 0 8px;
		}
	}
	@keyframes puls {
		50% {
			scale: 1.35;
			opacity: 0.6;
		}
	}
	@keyframes wandern {
		to {
			stroke-dashoffset: -36;
		}
	}
	@keyframes rieseln {
		from {
			translate: 0 -40px;
			opacity: 0;
		}
		20% {
			opacity: 1;
		}
		to {
			translate: 6px 40px;
			opacity: 0;
		}
	}
	@keyframes wehen {
		50% {
			translate: 4px 10px;
			rotate: 40deg;
		}
	}
	@keyframes flackern {
		50% {
			scale: 0.85 1.12;
			opacity: 0.85;
		}
	}
	@keyframes schwingen {
		50% {
			rotate: 3deg;
		}
	}
	@keyframes fuellen {
		from {
			scale: 0 1;
		}
	}
	@keyframes ring {
		from {
			stroke-dasharray: 0 76;
		}
	}
	@keyframes stempeln {
		from {
			opacity: 0;
			scale: 1.6;
		}
	}
</style>
