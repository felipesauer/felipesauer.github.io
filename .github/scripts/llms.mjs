// Builds /llms.txt (https://llmstxt.org/) for the root of this host from
// index.html: the page's title and description, then one entry per project
// section (its name, site, summary and source). When a project's site serves
// its own llms.txt, that file is linked too. index.html stays the only list
// of projects; this file follows it. Run by .github/workflows/llms.yml.
// No dependencies: Node 20+ only. OFFLINE=1 skips the llms.txt lookups.
import { readFile, writeFile } from 'node:fs/promises';

const SITE = 'https://felipesauer.github.io/';
const OUT = process.env.LLMS_FILE ?? 'llms.txt';
// Package registries and GitHub itself never serve a project's llms.txt.
const NO_LLMS_HOSTS = /(^|\.)(github\.com|npmjs\.com|packagist\.org)$/;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(Number.parseInt(e.slice(e[1].toLowerCase() === 'x' ? 2 : 1), e[1].toLowerCase() === 'x' ? 16 : 10));
    return ENTITIES[e.toLowerCase()] ?? m;
  });
const text = (html) => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const label = (s) => s.replace(/[[\]]/g, '');

/** Title, description and project sections of index.html. */
export function parseIndex(html) {
  const title = text(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  const description = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');
  const projects = [...html.matchAll(/<section>([\s\S]*?)<\/section>/g)].flatMap(([, body]) => {
    const heading = body.match(/<h2[^>]*>\s*<a href="([^"]+)">([\s\S]*?)<\/a>/);
    if (!heading) return [];
    const paragraphs = [...body.matchAll(/<p(?:\s+class="([^"]*)")?>([\s\S]*?)<\/p>/g)];
    const summary = paragraphs.find(([, cls]) => cls !== 'links');
    const links = paragraphs
      .filter(([, cls]) => cls === 'links')
      .flatMap(([, , inner]) => [...inner.matchAll(/<a href="([^"]+)">([\s\S]*?)<\/a>/g)].map(([, href, name]) => ({ href: decode(href), name: text(name) })));
    return [{ name: text(heading[2]), url: decode(heading[1]), summary: summary ? text(summary[2]) : '', links }];
  });
  return { title, description, projects };
}

/** The project's own llms.txt URL, if its site answers with one. */
async function findLlms(site) {
  let url;
  try {
    url = new URL('llms.txt', site.endsWith('/') ? site : `${site}/`);
  } catch {
    return undefined;
  }
  if (url.protocol !== 'https:' || NO_LLMS_HOSTS.test(url.hostname)) return undefined;
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return undefined;
    // An llms.txt starts with its H1; a 200 HTML page does not.
    return (await res.text()).trimStart().startsWith('# ') ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Where to look for a project's llms.txt: its own link and, for each GitHub
 * repository the section links, the GitHub Pages site that repository serves.
 */
export function siteCandidates(project) {
  const pages = [project.url, ...project.links.map((l) => l.href)].flatMap((href) => {
    const repo = href.match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/?$/);
    return repo ? [`https://${repo[1].toLowerCase()}.github.io/${repo[2]}/`] : [];
  });
  return [...new Set([project.url, ...pages])];
}

export function renderLlms({ title, description, projects }) {
  const lines = [`# ${title}`, ''];
  if (description) lines.push(`> ${description}`, '');
  lines.push('Each project publishes its own site from its own repository. All repositories: https://github.com/felipesauer', '');
  lines.push('## Projects', '');
  for (const p of projects) {
    const extras = p.links.filter((l) => l.href !== p.url).map((l) => `${l.name[0].toUpperCase()}${l.name.slice(1)}: ${l.href}`);
    const notes = [p.summary, ...extras.map((e) => `${e}.`)].join(' ').trim();
    lines.push(notes ? `- [${label(p.name)}](${p.url}): ${notes}` : `- [${label(p.name)}](${p.url})`);
  }
  lines.push('');
  const docs = projects.filter((p) => p.llms);
  if (docs.length) {
    lines.push('## Project docs for LLMs', '', ...docs.map((p) => `- [${label(p.name)} llms.txt](${p.llms})`), '');
  }
  return lines.join('\n');
}

const index = parseIndex(await readFile('index.html', 'utf8'));
if (!process.env.OFFLINE) {
  await Promise.all(
    index.projects.map(async (p) => {
      for (const site of siteCandidates(p)) {
        p.llms = await findLlms(site);
        if (p.llms) break;
      }
    }),
  );
}
await writeFile(OUT, renderLlms(index));
console.log(`${OUT}: ${index.projects.length} projects, ${index.projects.filter((p) => p.llms).length} with llms.txt (site ${SITE})`);
