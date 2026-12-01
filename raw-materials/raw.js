// Pudding Cup raw materials: a chart link opens the chart full size in a dialog, with its caption.
// Without this script the links simply open the image. Ctrl/Cmd/middle-click still opens a new tab.
const viewer = document.querySelector('.viewer');
const img = viewer?.querySelector('img');
const cap = viewer?.querySelector('.viewer-cap');

if (viewer && typeof viewer.showModal === 'function') {
	document.addEventListener('click', (e) => {
		const link = e.target.closest('a.zoom');
		if (!link || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		e.preventDefault();
		const figure = link.closest('figure');
		img.src = link.getAttribute('href');
		img.alt = link.querySelector('img')?.alt ?? '';
		cap.textContent = figure?.querySelector('figcaption')?.textContent ?? '';
		viewer.showModal();
	});
	// a click on the dimmed backdrop (outside the dialog's box) closes it
	viewer.addEventListener('click', (e) => {
		const r = viewer.getBoundingClientRect();
		const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
		if (outside) viewer.close();
	});
}

// Tabs: the original material and the 2021 vs 2026 graphs. Arrow keys move between tabs;
// the address #data-2026 (or a link to anything inside a panel) opens that panel.
const tabs = [...document.querySelectorAll('.tabs [role="tab"]')];
const panelOf = (tab) => document.getElementById(tab.getAttribute('aria-controls'));
function selectTab(tab, focus) {
	for (const t of tabs) {
		const on = t === tab;
		t.setAttribute('aria-selected', String(on));
		t.tabIndex = on ? 0 : -1;
		panelOf(t).hidden = !on;
	}
	if (focus) tab.focus();
}
function fromHash() {
	const id = decodeURIComponent(location.hash.slice(1));
	const el = id && document.getElementById(id);
	const tab = el && tabs.find((t) => panelOf(t).contains(el));
	selectTab(tab || tabs[0]);
	if (tab && el) el.scrollIntoView();
}
if (tabs.length) {
	tabs.forEach((tab, i) => {
		tab.addEventListener('click', () => {
			selectTab(tab);
			history.replaceState(null, '', i === 0 ? location.pathname + location.search : '#' + tab.getAttribute('aria-controls'));
		});
		tab.addEventListener('keydown', (e) => {
			const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
			if (n === undefined) return;
			e.preventDefault();
			const next = tabs[(n + tabs.length) % tabs.length];
			selectTab(next, true);
			history.replaceState(null, '', n === 0 || next === tabs[0] ? location.pathname + location.search : '#' + next.getAttribute('aria-controls'));
		});
	});
	window.addEventListener('hashchange', fromHash);
	fromHash();
}
