<!--
	SpeechBubble: a torn paper note with a tail pointing down at whoever speaks.

	Props
	- color   text colour (#rrggbb). Use the speaker's text colour from MEEPLE in color.js.
	- tailX   where the tail sits, as a % of the bubble width (0-100)    (default 50)
	- seed    changes the torn edge                                       (default 1)
	- paper   paper colour                                                (default '#fffdf6')
	- children  the words
	Extra attributes (id, class, aria-*) go on the outer element.
-->
<script>
	import { tornClip } from './torn.js';
	let { color = '#2a241d', tailX = 50, seed = 1, paper = '#fffdf6', children, ...rest } = $props();
	let tx = $derived(Math.max(8, Math.min(92, tailX)));
</script>

<div class="bubble" {...rest}>
	<div class="paper" style:clip-path={tornClip(seed)} style:background={paper} style:color={color} style:--edge={color}>
		{@render children?.()}
	</div>
	<svg class="tail" style:left="{tx}%" width="22" height="16" viewBox="0 0 22 16" aria-hidden="true">
		<path d="M0 0 L22 0 L6 16 Z" fill={paper} />
		<path d="M22 0 L6 16 L0 0" fill="none" stroke={color} stroke-width="2" stroke-linejoin="round" />
	</svg>
</div>

<style>
	.bubble {
		position: relative;
		filter: drop-shadow(1px 2px 1.5px rgb(59 42 26 / 0.3));
		padding-bottom: 14px;
	}
	.paper {
		padding: 0.7em 1em 0.8em;
		box-shadow: inset 0 0 0 2px var(--edge);
	}
	.tail {
		position: absolute;
		bottom: 0;
		transform: translateX(-50%);
		display: block;
	}
</style>
