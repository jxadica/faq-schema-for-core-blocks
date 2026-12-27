# FAQ Schema for Core Blocks

Adds [FAQPage](https://schema.org/FAQPage) structured data (JSON-LD) to the WordPress core **Accordion** and **Details** blocks. No new block, no front-end JavaScript or CSS.

WordPress has good blocks for showing questions and answers, but neither describes them to machines. This plugin adds that description and leaves the page looking exactly as it did.

> **About Google:** Google [stopped showing FAQ rich results](https://developers.google.com/search/updates) on 7 May 2026. This plugin outputs valid schema.org data, but it will **not** produce FAQ drop-downs in Google Search.

![Screenshot: the FAQ Schema panel in the block sidebar](docs/screenshot.png)
<!-- TODO: add the screenshot or GIF at docs/screenshot.png -->

## Features

- An **Output as FAQ schema** toggle on the Accordion and Details blocks, off by default.
- One `FAQPage` script per page, however many blocks are enabled.
- Answers converted to plain text: HTML, shortcodes and decorative icons are removed.
- Incomplete pairs and repeated questions are left out.
- Editor script loads only in the block editor.
- Translation-ready.

## Requirements

- WordPress 6.9 or later
- PHP 7.4 or later

## Installation

The compiled script is not committed to Git, so build a ZIP first:

```bash
npm install
npm run build
npm run plugin-zip
```

Then in WordPress go to **Plugins → Add New → Upload Plugin**, choose `faq-schema-for-core-blocks.zip` and activate it.

## Usage

1. Add an Accordion or Details block.
2. Select the block itself (for Accordion, the outer block, not an item).
3. In the **Settings** tab of the sidebar, open **FAQ Schema** and turn on **Output as FAQ schema**.

## Development

You need Node.js 22.13 or later.

```bash
npm install
npm run build        # or `npm start` to rebuild on change
npm run env:start    # WordPress at http://localhost:8888 (admin / password)
```

`env:start` uses the experimental WordPress Playground runtime of [`@wordpress/env`](https://www.npmjs.com/package/@wordpress/env), so Docker is not needed. With Docker Desktop installed you can use the standard runtime instead:

```bash
npm run env:start:docker   # the same as `npx wp-env start`
```

The Playground runtime currently starts the latest WordPress whatever `core` says in `.wp-env.json`.

**LocalWP instead:** create a site, then install the ZIP as described above.

| Command | What it does |
| --- | --- |
| `npm test` | End-to-end tests against the running site |
| `npm run lint:js` | Lints the JavaScript |
| `npm run env:stop` | Stops the environment |

The tests publish temporary pages, check the JSON-LD a visitor receives, and delete the pages. Run them on a local site only. Set `WP_BASE_URL`, `WP_USERNAME` and `WP_PASSWORD` to use a site other than the default.

## How it works

The plugin **extends** core blocks through filters and never changes their saved markup, so deactivating it does not break any content.

**In the editor (JavaScript)**

1. `blocks.registerBlockType` adds a `faqSchema` boolean to the two blocks. It is stored in the block comment, for example `<!-- wp:details {"faqSchema":true} -->`.
2. `editor.BlockEdit`, wrapped with `createHigherOrderComponent`, adds the toggle inside `InspectorControls`.

**On the server (PHP)**

1. `register_block_type_args` registers the same attribute.
2. `render_block_core/accordion` and `render_block_core/details` run for each block. When the toggle is on, `WP_HTML_Processor` reads the questions and answers from the rendered HTML. The HTML itself is returned untouched.
3. `wp_footer` prints everything collected as one script, encoded with `wp_json_encode()`.

**Why parse HTML instead of reading attributes?** The Accordion title and the Details summary are stored in the markup, so the server does not receive them as block attributes.

**Build:** `@wordpress/scripts` compiles `src/` into `build/`, and writes `index.asset.php`, which lists the script's WordPress dependencies for `wp_enqueue_script()`. There is no `block.json` because the plugin registers no block of its own.

```
faq-schema-for-core-blocks.php   Plugin header, loads the files below
includes/attributes.php          Registers the attribute in PHP
includes/editor.php              Enqueues the editor script
includes/extract.php             Turns block HTML into question/answer pairs
includes/schema.php              Collects pairs and prints the JSON-LD
src/attribute.js                 Adds the attribute in the editor
src/inspector-control.js         Adds the sidebar toggle
tests/e2e.mjs                    End-to-end tests
```

## Known limitations

- Blocks outside the page body that render after the footer are not included.
- A Details block whose summary is just the word "Details" is skipped, because that is the block's placeholder text.
- A block nested inside an answer is read as part of that answer.
- On archive pages that show full post content, FAQs from all listed posts are combined.

## License

[GPL-2.0-or-later](LICENSE)
