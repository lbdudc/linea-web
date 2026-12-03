import { links } from './links';

// The pieces of LINEA, as the landing's "ecosystem" section shows them. Items are [label, link].
export const ecosystem: { icon: string; name: string; text: string; items: [string, string][] }[] = [
	{
		icon: 'monitor',
		name: 'Web app',
		text: 'Lines, feature models, products and generations in the browser. Published as Docker images.',
		items: [['linea-server', links.docker.server], ['linea-client', links.docker.client], ['linea-plugin-runner (optional)', links.docker.runner]],
	},
	{
		icon: 'terminal',
		name: 'Command line',
		text: 'The same work from a shell, with your editor and git. Runs on Bun, also offline.',
		items: [['@lbdudc/linea-cli', links.npm.cli], ['CLI guide', '/get-started/cli/']],
	},
	{
		icon: 'package',
		name: 'Libraries',
		text: 'The engine and the git host layer, to build your own tools and CI steps.',
		items: [['linea-core', links.npm.core], ['linea-git', links.npm.git], ['linea-ci', links.npm.ci], ['linea-plugin-sdk', links.npm.sdk]],
	},
	{
		icon: 'puzzle',
		name: 'Plugins',
		text: 'Feature model analysis, AI agents, a code editor and an MCP server for AI clients.',
		items: [['Plugin catalog', '/plugins/'], ['linea-plugins', links.repo.plugins]],
	},
	{
		icon: 'layers',
		name: 'Metamodels',
		text: 'The languages that describe what a line is made of: data, GIS, forms, menus and more.',
		items: [['linea-metamodels', links.repo.metamodels], ['About metamodels', '/concepts/metamodels/']],
	},
	{
		icon: 'box',
		name: 'Examples',
		text: 'A calculator line, its modules and products, ready to generate.',
		items: [['linea-examples', links.repo.examples], ['Walkthrough', '/get-started/examples/']],
	},
	{
		icon: 'branch',
		name: 'Git hosts',
		text: 'The source of truth: the built-in local host, GitLab or GitHub.',
		items: [['Git hosts', '/configure/git-hosts/']],
	},
];
