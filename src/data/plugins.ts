import { links } from './links';

// The catalog shown on /plugins/. Mirrors marketplace.json of lbdudc/linea-plugins: add an entry here when a plugin is added there.
export interface Plugin {
	id: string;
	name: string;
	icon: string; // an icon of components/Icon.astro
	summary: string;
	/** What it is for: the problem it solves, in a sentence or two. */
	purpose: string;
	features: string[];
	/** Where it runs. */
	runs: 'in LINEA' | 'in LINEA + service' | 'service';
	/** Extra container or package the plugin needs, if any. */
	needs?: string;
	tags: string[];
	source: string;
	docs?: string;
	/** A screenshot of src/assets/screens (<name>-dark.jpg / <name>-light.jpg) and what it shows. */
	shot?: { name: string; alt: string };
}

const src = (dir: string) => `${links.repo.plugins}/tree/main/${dir}`;

export const plugins: Plugin[] = [
	{
		id: 'analytics-plugin',
		name: 'Feature model analysis',
		icon: 'chart',
		summary: 'Analyses the feature model of a line with flamapy.',
		purpose:
			'Tells you whether your feature model is healthy before you derive anything: which features are always selected, which can never be, whether any product exists at all, and how many.',
		features: ['Core and dead features', 'Satisfiability and number of configurations', 'Figures strip and analysis panel on the line'],
		runs: 'in LINEA + service',
		needs: 'The flamapy service: image ghcr.io/lbdudc/linea-flamapy (started by LINEA’s plugin runner)',
		tags: ['analysis', 'feature model', 'flamapy', 'quality'],
		source: src('analytics-plugin'),
		shot: { name: 'plugin-analysis', alt: 'The analysis panel under the feature model editor: figures of the model on the toolbar, satisfiability, dead and false-optional features' },
	},
	{
		id: 'agents-plugin',
		name: 'AI agents',
		icon: 'bot',
		summary: 'Four agents that keep a line and its products in step, working on issues.',
		purpose:
			'Four agents carry changes between a line and its products, and help each one evolve. They work on issues: a person decides in each one. Their pages are under Agents, where you see what waits for you.',
		features: ['Harvester: products → line', 'Product updater: line → products', 'SPL and product evolvers', 'A person decides in every issue'],
		runs: 'in LINEA + service',
		needs: 'The agents service: image ghcr.io/lbdudc/linea-agents, with its own database and an API key for your AI provider',
		tags: ['ai', 'agents', 'sync', 'automation'],
		source: src('agents-plugin'),
		shot: { name: 'plugin-agents', alt: 'The Agents page with sample data: issues waiting for a person, and the four agents between the line and its products' },
	},
	{
		id: 'spl-code-editor',
		name: 'SPL code editor',
		icon: 'file',
		summary: 'Edit the code of a simple SPL in the browser, with its features beside it.',
		purpose:
			'For lines that keep their code in one repository: open and edit files without leaving LINEA, see which code belongs to which feature, and try a derivation without creating a product.',
		features: ['File editor in the Code tab', 'Feature ↔ code annotations', 'Trial derivation without a product', 'Limits for file size and extensions'],
		runs: 'in LINEA',
		tags: ['editor', 'code', 'annotations', 'derivation'],
		source: src('spl-code-editor'),
		shot: { name: 'plugin-code', alt: 'The Code tab of a line: file tree, editor and the annotation toolbar' },
	},
	{
		id: 'mcp-plugin',
		name: 'MCP server',
		icon: 'server',
		summary: 'Use a line from an AI client (Claude, Cursor…) over the Model Context Protocol.',
		purpose:
			'Lets an AI assistant read and edit a line (its feature model, products and generations) as the person who connects, so permissions, validation and git stay LINEA’s.',
		features: ['One endpoint per line: /mcp/<line id>', 'Tools for the feature model, products and generation', 'Read-only mode (?readonly=true)', 'Acts as the person who connects: their token on every request'],
		runs: 'in LINEA + service',
		needs: 'The MCP service: image ghcr.io/lbdudc/linea-mcp (started by LINEA’s plugin runner). For stdio-only clients: npx @lbdudc/linea-plugin-mcp',
		tags: ['ai', 'mcp', 'claude', 'cursor', 'integration'],
		source: src('mcp-plugin'),
		docs: links.npm.mcp,
	},
];
