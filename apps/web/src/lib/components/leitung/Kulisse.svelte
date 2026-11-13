<!--
	Kulisse der Leitungsseiten (Feinschliff 13.11.): Familien sehen auf ihrer
	Startseite die Lagerlandschaft, die Leitung bekommt ihren Arbeitsort, das
	Dorf mit Pfarrkirche und Pfarrheim am Abend, als ruhige Silhouette am
	unteren Fensterrand. Reine Dekoration hinter dem Inhalt: blass genug, dass
	Text darüber lesbar bleibt, fest am Fenster, ohne Bewegung.
-->
<div class="kulisse" aria-hidden="true">
	<svg viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice">
		<!-- ferne Hügel -->
		<path class="fern" d="M0 150C200 108 380 118 560 140s340-42 540-16 240 26 340-6v122H0Z" />
		<!-- Wald am Hang -->
		<g class="wald">
			<path d="m150 176 16-38 16 38zM186 180l13-30 13 30zM226 178l18-44 18 44z" />
			<path d="m1210 172 17-40 17 40zM1250 176l13-30 13 30zM1290 170l19-46 19 46z" />
			<circle cx="420" cy="166" r="20" />
			<circle cx="452" cy="172" r="15" />
			<circle cx="1120" cy="160" r="22" />
		</g>
		<!-- naher Hügel -->
		<path class="nah" d="M0 186c240-34 480-16 720-6s480-30 720-4v64H0Z" />
		<!-- Pfarrkirche -->
		<g class="bau">
			<path d="M918 172V96h28v76zM914 96l18-44 18 44z" />
			<path d="M931 52v-14M925 43h12" class="kreuz" />
			<path d="M946 172v-42h78v42zM940 130l45-26 45 26z" />
		</g>
		<path
			class="fenster"
			d="M927 112h10v16h-10zM962 142h9v18h-9zM984 142h9v18h-9zM1006 142h9v18h-9z"
		/>
		<!-- Pfarrheim -->
		<g class="bau">
			<path d="M742 178v-34h112v34zM734 144l64-24 64 24z" />
		</g>
		<path class="fenster" d="M756 152h14v14h-14zM782 152h14v14h-14zM826 152h14v14h-14z" />
		<path class="tuer" d="M804 156h14v22h-14z" />
		<!-- Bäume im Ort -->
		<g class="wald">
			<circle cx="700" cy="164" r="18" />
			<circle cx="884" cy="168" r="14" />
			<circle cx="1058" cy="162" r="19" />
			<path d="M698 178h4v10h-4zM882 178h4v10h-4zM1056 176h4v12h-4z" />
		</g>
		<!-- Wiese im Vordergrund -->
		<path class="vorne" d="M0 208c300-18 700 12 1440-12v44H0Z" />
	</svg>
</div>

<style>
	.kulisse {
		position: fixed;
		z-index: -1;
		left: var(--leiste-breite, 0px);
		right: 0;
		/* Am Handy über der unteren Leiste. */
		bottom: calc(56px + env(safe-area-inset-bottom, 0px));
		height: 150px;
		pointer-events: none;
		/* Nach oben weich in den Seitengrund auslaufen. */
		mask-image: linear-gradient(to bottom, transparent 0, #000 38%);
	}
	@media (min-width: 960px) {
		.kulisse {
			bottom: 0;
			height: 240px;
		}
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
	}
	.fern {
		fill: #e4efee;
	}
	.nah {
		fill: #d5e6e4;
	}
	.vorne {
		fill: #c9dfdc;
	}
	.wald {
		fill: #c3dbd8;
	}
	.bau {
		fill: #b7d2d0;
	}
	.kreuz {
		fill: none;
		stroke: #b7d2d0;
		stroke-width: 3;
		stroke-linecap: round;
	}
	/* Warmes Licht in den Fenstern: Am Abend wird geplant. */
	.fenster {
		fill: #f6e3ad;
	}
	.tuer {
		fill: #a5c4c1;
	}
	@media print {
		.kulisse {
			display: none;
		}
	}
</style>
