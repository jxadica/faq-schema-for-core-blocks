/**
 * End-to-end tests against a running local WordPress (npm run env:start).
 *
 * Creates temporary pages, reads the JSON-LD from the front end, then deletes
 * them. The default login is the public one that wp-env sets up.
 */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

const BASE = process.env.WP_BASE_URL ?? 'http://localhost:8888';
const USER = process.env.WP_USERNAME ?? 'admin';
const PASSWORD = process.env.WP_PASSWORD ?? 'password';
// Stops the Playground runtime from logging visitors in automatically.
const VISITOR = 'playground_auto_login_already_happened=1';

const created = [];
let session;
let nonce;

/* Block markup, exactly as the WordPress 7.2 editor saves it. */

const attrs = ( faq ) => ( faq ? ' {"faqSchema":true}' : '' );

const paragraph = ( html ) =>
	`<!-- wp:paragraph -->\n<p>${ html }</p>\n<!-- /wp:paragraph -->`;

const item = ( [ question, answer ] ) => `<!-- wp:accordion-item -->
<div class="wp-block-accordion-item"><!-- wp:accordion-heading -->
<h3 class="wp-block-accordion-heading has-icon has-icon-right"><button type="button" class="wp-block-accordion-heading__toggle"><span class="wp-block-accordion-heading__toggle-title">${ question }</span><span class="wp-block-accordion-heading__toggle-icon" aria-hidden="true">+</span></button></h3>
<!-- /wp:accordion-heading -->

<!-- wp:accordion-panel -->
<div role="region" class="wp-block-accordion-panel">${ answer }</div>
<!-- /wp:accordion-panel --></div>
<!-- /wp:accordion-item -->`;

const accordion = (
	items,
	faq = true
) => `<!-- wp:accordion${ attrs( faq ) } -->
<div role="group" class="wp-block-accordion">${ items
	.map( item )
	.join( '\n\n' ) }</div>
<!-- /wp:accordion -->`;

const details = ( question, answer, faq = true ) => `<!-- wp:details${ attrs(
	faq
) } -->
<details class="wp-block-details"><summary>${ question }</summary>${ answer }</details>
<!-- /wp:details -->`;

/* Helpers */

async function login() {
	const response = await fetch( `${ BASE }/wp-login.php`, {
		method: 'POST',
		redirect: 'manual',
		headers: {
			Cookie: `wordpress_test_cookie=WP%20Cookie%20check; ${ VISITOR }`,
		},
		body: new URLSearchParams( {
			log: USER,
			pwd: PASSWORD,
			testcookie: '1',
		} ),
	} );

	session = [
		VISITOR,
		...response.headers.getSetCookie().map( ( c ) => c.split( ';' )[ 0 ] ),
	].join( '; ' );

	const nonceResponse = await fetch(
		`${ BASE }/wp-admin/admin-ajax.php?action=rest-nonce`,
		{ headers: { Cookie: session } }
	);
	nonce = await nonceResponse.text();
}

async function api( route, method, body ) {
	const response = await fetch( `${ BASE }/?rest_route=${ route }`, {
		method,
		headers: {
			Cookie: session,
			'X-WP-Nonce': nonce,
			'Content-Type': 'application/json',
		},
		body: body && JSON.stringify( body ),
	} );
	assert.ok( response.ok, `${ method } ${ route }: ${ response.status }` );
	return response.json();
}

/**
 * Publishes a page and returns what a visitor receives.
 *
 * @param {string} content Block markup.
 */
async function render( content ) {
	const page = await api( '/wp/v2/pages', 'POST', {
		title: 'FAQ schema test',
		status: 'publish',
		content,
	} );
	created.push( page.id );

	const response = await fetch( `${ BASE }/?page_id=${ page.id }`, {
		headers: { Cookie: VISITOR },
	} );
	const html = await response.text();
	const scripts = [
		...html.matchAll(
			/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g
		),
	].map( ( match ) => match[ 1 ] );

	return { html, scripts };
}

/**
 * Checks the FAQPage structure and returns [question, answer] pairs.
 *
 * @param {string[]} scripts JSON-LD script bodies.
 */
function readFaqs( scripts ) {
	assert.equal( scripts.length, 1, 'expected exactly one JSON-LD script' );
	const data = JSON.parse( scripts[ 0 ] );

	assert.equal( data[ '@context' ], 'https://schema.org' );
	assert.equal( data[ '@type' ], 'FAQPage' );
	assert.ok( data.mainEntity.length > 0 );

	return data.mainEntity.map( ( question ) => {
		assert.equal( question[ '@type' ], 'Question' );
		assert.equal( question.acceptedAnswer[ '@type' ], 'Answer' );
		assert.ok( question.name.trim() );
		assert.ok( question.acceptedAnswer.text.trim() );
		return [ question.name, question.acceptedAnswer.text ];
	} );
}

before( login );

after( async () => {
	for ( const id of created ) {
		await api( `/wp/v2/pages/${ id }&force=true`, 'DELETE' );
	}
} );

/* Tests */

test( 'prints nothing when the toggle is off', async () => {
	const { scripts } = await render(
		accordion( [ [ 'Q', paragraph( 'A' ) ] ], false ) +
			details( 'D', paragraph( 'A' ), false )
	);
	assert.equal( scripts.length, 0 );
} );

test( 'reads every item of an Accordion', async () => {
	const { scripts } = await render(
		accordion( [
			[ 'First?', paragraph( 'One.' ) ],
			[ 'Second?', paragraph( 'Two.' ) + paragraph( 'Three.' ) ],
		] )
	);
	assert.deepEqual( readFaqs( scripts ), [
		[ 'First?', 'One.' ],
		[ 'Second?', 'Two. Three.' ],
	] );
} );

test( 'merges several blocks into one script', async () => {
	const { scripts } = await render(
		accordion( [ [ 'From accordion?', paragraph( 'Yes.' ) ] ] ) +
			details( 'From details?', paragraph( 'Also yes.' ) )
	);
	assert.deepEqual( readFaqs( scripts ), [
		[ 'From accordion?', 'Yes.' ],
		[ 'From details?', 'Also yes.' ],
	] );
} );

test( 'skips empty questions and empty answers', async () => {
	const { scripts } = await render(
		accordion( [
			[ 'No answer?', paragraph( '' ) ],
			[ '', paragraph( 'No question.' ) ],
			[ 'Only spaces?', paragraph( '&nbsp; ' ) ],
			[ 'Complete?', paragraph( 'Yes.' ) ],
		] ) +
			details( '', paragraph( 'No summary.' ) ) +
			details( 'Details', paragraph( 'Default summary.' ) )
	);
	assert.deepEqual( readFaqs( scripts ), [ [ 'Complete?', 'Yes.' ] ] );
} );

test( 'prints nothing when no pair is complete', async () => {
	const { scripts } = await render( details( 'Empty?', paragraph( '' ) ) );
	assert.equal( scripts.length, 0 );
} );

test( 'turns nested formatting into plain text', async () => {
	const list =
		'<!-- wp:list -->\n<ul class="wp-block-list"><!-- wp:list-item -->\n<li>one</li>\n<!-- /wp:list-item --><!-- wp:list-item -->\n<li>two</li>\n<!-- /wp:list-item --></ul>\n<!-- /wp:list -->';
	const { scripts } = await render(
		details(
			'What is <em>bold</em> &amp; new?',
			paragraph(
				'<strong>F</strong>AQ with a <a href="https://example.com">link</a>,<br>a break &amp; [gallery] "quotes" Ə.'
			) +
				list +
				paragraph( 'Literal &lt;/script&gt; text.' )
		)
	);
	assert.deepEqual( readFaqs( scripts ), [
		[
			'What is bold & new?',
			'FAQ with a link, a break & "quotes" Ə. one two Literal </script> text.',
		],
	] );
	assert.ok( ! scripts[ 0 ].includes( '<' ), 'raw < inside the script tag' );
} );

test( 'reads a nested block as part of the outer answer', async () => {
	const { scripts } = await render(
		accordion( [
			[
				'Outer?',
				paragraph( 'Intro.' ) +
					accordion( [ [ 'Inner?', paragraph( 'Deep.' ) ] ], false ),
			],
		] )
	);
	assert.deepEqual( readFaqs( scripts ), [
		[ 'Outer?', 'Intro. Inner? Deep.' ],
	] );
} );

test( 'lists a repeated question once', async () => {
	const block = details( 'Again?', paragraph( 'Yes.' ) );
	const { scripts } = await render( block + block );
	assert.deepEqual( readFaqs( scripts ), [ [ 'Again?', 'Yes.' ] ] );
} );

test( 'leaves the visible output unchanged and adds no assets', async () => {
	const visible = ( html ) => html.match( /<details[\s\S]*<\/details>/ )[ 0 ];
	const answer = paragraph( 'Some <strong>bold</strong> text.' );

	const on = await render( details( 'Same?', answer ) );
	const off = await render( details( 'Same?', answer, false ) );

	assert.equal( visible( on.html ), visible( off.html ) );
	assert.ok( ! on.html.includes( 'plugins/faq-schema' ) );
} );
