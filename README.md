# felipesauer.github.io

The root of [felipesauer.github.io](https://felipesauer.github.io/): an entry page that lists my open source projects,
and the `robots.txt` that every project site under this host shares.

## Project sites under this host

| Site | Repository |
|---|---|
| [felipesauer.github.io/monitor-sefaz](https://felipesauer.github.io/monitor-sefaz/) | [felipesauer/monitor-sefaz](https://github.com/felipesauer/monitor-sefaz) |

Each project publishes its own site from its own repository. This repository holds only the root of the host.

mnema moved to the [mnema-work](https://github.com/mnema-work) organization and lives at [mnema.work](https://mnema.work/).
The pages under `mnema/` and the `404.html` keep its old addresses here alive: each old page sends the reader to the
same page at mnema.work, and any other path under `/mnema/` lands on the same path there.

## robots.txt

Search engines read `robots.txt` only at the root of a host, so a project site cannot point at its own sitemap from
its own path. The `robots.txt` here lists the sitemap of every project site above; a new project site adds its line.

## llms.txt

`llms.txt` follows the [llmstxt.org](https://llmstxt.org/) format and tells AI assistants and crawlers what each project
is and where its site and source live. It is generated from `index.html` by `.github/scripts/llms.mjs`, through the
`llms.yml` workflow on every change to `index.html` and once a day. The daily run links a project's own `llms.txt` as
soon as its site starts serving one. Edit `index.html`, never `llms.txt`.
