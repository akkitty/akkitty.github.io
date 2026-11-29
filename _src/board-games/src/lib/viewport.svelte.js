// Viewport size for charts and full-screen blocks.
// Height comes from window.innerHeight (not vh) and only updates when the width changes, so the phone
// address bar showing and hiding doesn't resize things mid-scroll. +layout.svelte calls watchViewport()
// once; it also sets the CSS variable --viewport-height in px.

export const viewport = $state({ width: 0, height: 0 });

export function watchViewport() {
	const root = document.documentElement;

	function update(force = false) {
		const width = window.innerWidth;
		if (!force && width === viewport.width) return;
		viewport.width = width;
		viewport.height = window.innerHeight;
		root.style.setProperty('--viewport-height', `${viewport.height}px`);
	}

	const onResize = () => update();
	update(true);
	window.addEventListener('resize', onResize);
	return () => window.removeEventListener('resize', onResize);
}
