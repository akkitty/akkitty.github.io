<!--
	ThoughtBubble: a torn paper cloud-note with little circles trailing down to the thinker.

	Props
	- color   text colour (#rrggbb)                                     (default ink)
	- tailX   where the trail of circles ends, % of the bubble width   (default 20)
	- seed    changes the torn edge                                     (default 4)
	- paper   paper colour                                              (default '#fffdf6')
	- children  the words
-->
<script>
	import { tornClip } from './torn.js';
	let { color = '#2a241d', tailX = 20, seed = 4, paper = '#fffdf6', children, ...rest } = $props();
	let tx = $derived(Math.max(6, Math.min(94, tailX)));
</script>

<div class="bubble" {...rest}>
	<div class="paper" style:clip-path={tornClip(seed, 2.2, 14)} style:background={paper} style:color={color} style:--edge={color}>
		{@render children?.()}
	</div>
	<span class="dot big" style:left="{tx}%" style:background={paper} style:border-color={color}></span>
	<span class="dot small" style:left="calc({tx}% - 10px)" style:background={paper} style:border-color={color}></span>
</div>

<style>
	.bubble {
		position: relative;
		filter: drop-shadow(1px 2px 1.5px rgb(59 42 26 / 0.3));
		padding-bottom: 22px;
	}
	.paper {
		padding: 0.7em 1.1em 0.8em;
		border-radius: 1.4em;
		box-shadow: inset 0 0 0 2px var(--edge);
	}
	.dot {
		position: absolute;
		border: 2px solid;
		border-radius: 50%;
		transform: translateX(-50%);
	}
	.big {
		width: 12px;
		height: 12px;
		bottom: 9px;
	}
	.small {
		width: 7px;
		height: 7px;
		bottom: 0;
	}
</style>
