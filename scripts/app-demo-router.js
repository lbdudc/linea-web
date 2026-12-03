// Moves between the captured views. Nothing talks to a server: clicks are matched to a view by address or by label.
const root = document.getElementById('demo');
const TABS = { Overview: '', Products: 'products', Modules: 'modules', Models: 'models', Configuration: 'models', History: 'history', 'Versions & syncs': 'history', 'CI/CD': 'cicd' };
const has = (key) => !!document.querySelector(`template[data-view="${key}"]`);
let current = START;

const toast = (text) => {
	document.querySelector('.demo-toast')?.remove();
	const t = Object.assign(document.createElement('div'), { className: 'demo-toast', textContent: text });
	t.setAttribute('role', 'status');
	document.body.append(t);
	setTimeout(() => t.remove(), 3200);
};
const show = (key) => {
	if (!has(key)) return false;
	current = key;
	root.replaceChildren(document.querySelector(`template[data-view="${key}"]`).content.cloneNode(true));
	scrollTo(0, 0);
	parent.postMessage({ demoView: key }, '*');
	return true;
};
const NOT_HERE = 'This is a demo with sample data. Install LINEA to use this.';

document.addEventListener('submit', (e) => e.preventDefault());
document.addEventListener('click', (e) => {
	const el = e.target.closest('a[href],button,[role=tab],input,label,select');
	if (el?.matches('input,label,select')) return;
	e.preventDefault();
	if (el) {
		const href = el.getAttribute('href');
		if (href && ROUTES[href] && show(ROUTES[href])) return;
		// (an icon button goes by its aria-label)
		const label = el.textContent.replace(/[\d·]+$/g, '').replace(/\s+/g, ' ').trim() || el.getAttribute('aria-label') || '';
		// places a capture script says this view leads to, by the label clicked
		const link = Object.entries({ ...LINKS['*'], ...LINKS[current] }).find(([text]) => label === text || label.startsWith(`${text} `));
		if (link && show(link[1])) return;
		// tabs and side menu of the line or product on screen
		const [kind, name] = current.split(':');
		const tab = Object.keys(TABS).find((t) => label === t || label.startsWith(`${t} `));
		if (name && tab && show(TABS[tab] ? `${kind}:${name}:${TABS[tab]}` : `${kind}:${name}`)) return;
		if (/^Generate( product)?$/.test(label)) return toast('Generated v0.0.2. A merge request into main is waiting for review. (Demo)');
		if (/^Sync$/.test(label)) return toast('The product is up to date with its line. (Demo)');
	}
	// a line or product named where the click landed
	for (let n = e.target; n && n !== root; n = n.parentElement) {
		const text = n.textContent.trim();
		if (text.length > 60) break;
		const line = LINES.find((l) => text === l || text.startsWith(`${l}100`));
		if (line && show(`line:${line}`)) return;
		const product = PRODUCTS.find((p) => text === p);
		if (product && show(`product:${product}`)) return;
	}
	if (el) toast(NOT_HERE);
}, true);
document.addEventListener('change', (e) => {
	if (e.target.matches('input[type=checkbox]')) toast('Selection changed. In LINEA it is validated against the feature model as you tick. (Demo)');
});
addEventListener('message', (e) => e.data?.show && show(e.data.show));
show(location.hash.slice(1) || START) || show(START);