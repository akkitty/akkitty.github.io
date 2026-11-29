<!--
	Shared SVG filters for the scrapbook look. Mount once per page (Opening does this).
	Art components reference them with filter="url(#scrap-torn)" (see torn.js).
-->
<svg class="scrap-defs" aria-hidden="true" focusable="false" width="0" height="0">
	<defs>
		<!-- white torn paper border + soft shadow around any shape -->
		<filter id="scrap-torn" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
			<feMorphology in="SourceAlpha" operator="dilate" radius="3.5" result="grown" />
			<feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="7" result="noise" />
			<feDisplacementMap in="grown" in2="noise" scale="7" xChannelSelector="R" yChannelSelector="G" result="torn" />
			<feFlood flood-color="#fffdf6" result="paper" />
			<feComposite in="paper" in2="torn" operator="in" result="paperShape" />
			<feGaussianBlur in="torn" stdDeviation="1.8" result="blur" />
			<feOffset in="blur" dx="1.5" dy="2.5" result="offset" />
			<feFlood flood-color="#3b2a1a" flood-opacity="0.32" />
			<feComposite in2="offset" operator="in" result="shadow" />
			<feMerge>
				<feMergeNode in="shadow" />
				<feMergeNode in="paperShape" />
				<feMergeNode in="SourceGraphic" />
			</feMerge>
		</filter>
		<!-- the same, with a thinner border, for small pieces such as game boxes -->
		<filter id="scrap-torn-thin" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
			<feMorphology in="SourceAlpha" operator="dilate" radius="1.8" result="grown" />
			<feTurbulence type="fractalNoise" baseFrequency="0.12" numOctaves="2" seed="3" result="noise" />
			<feDisplacementMap in="grown" in2="noise" scale="3.5" xChannelSelector="R" yChannelSelector="G" result="torn" />
			<feFlood flood-color="#fffdf6" result="paper" />
			<feComposite in="paper" in2="torn" operator="in" result="paperShape" />
			<feGaussianBlur in="torn" stdDeviation="1.2" result="blur" />
			<feOffset in="blur" dx="1" dy="1.6" result="offset" />
			<feFlood flood-color="#3b2a1a" flood-opacity="0.28" />
			<feComposite in2="offset" operator="in" result="shadow" />
			<feMerge>
				<feMergeNode in="shadow" />
				<feMergeNode in="paperShape" />
				<feMergeNode in="SourceGraphic" />
			</feMerge>
		</filter>
	</defs>
</svg>

<style>
	.scrap-defs {
		position: absolute;
		width: 0;
		height: 0;
		overflow: hidden;
	}
</style>
