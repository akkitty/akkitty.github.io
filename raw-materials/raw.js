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
