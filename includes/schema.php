<?php
/**
 * Collects FAQs while the page renders and prints one FAQPage script.
 *
 * @package FaqSchemaForCoreBlocks
 */

defined( 'ABSPATH' ) || exit;

/**
 * Stores FAQ pairs for the current request.
 *
 * Questions are used as keys, so a block that renders twice adds nothing new.
 *
 * @param array[] $new_faqs Pairs to add.
 * @return array[] Every pair collected so far.
 */
function fsfcb_faq_store( array $new_faqs = array() ) {
	static $faqs = array();

	foreach ( $new_faqs as $faq ) {
		$key = md5( $faq['question'] );

		if ( ! isset( $faqs[ $key ] ) ) {
			$faqs[ $key ] = $faq;
		}
	}

	return array_values( $faqs );
}

/**
 * Reads FAQs from an enabled block. The visible output is returned unchanged.
 *
 * @param string $block_content Rendered block HTML.
 * @param array  $block         Parsed block.
 * @return string The same HTML.
 */
function fsfcb_collect_faqs( $block_content, $block ) {
	// Building an automatic excerpt renders blocks that are not shown on the page.
	if ( empty( $block['attrs']['faqSchema'] ) || doing_filter( 'get_the_excerpt' ) ) {
		return $block_content;
	}

	fsfcb_faq_store( fsfcb_extract_faqs( $block_content, $block['blockName'] ) );

	return $block_content;
}
add_filter( 'render_block_core/accordion', 'fsfcb_collect_faqs', 10, 2 );
add_filter( 'render_block_core/details', 'fsfcb_collect_faqs', 10, 2 );

/**
 * Prints the FAQPage JSON-LD in the footer, after all content has rendered.
 */
function fsfcb_print_schema() {
	$faqs = fsfcb_faq_store();

	if ( ! $faqs ) {
		return;
	}

	$questions = array();

	foreach ( $faqs as $faq ) {
		$questions[] = array(
			'@type'          => 'Question',
			'name'           => $faq['question'],
			'acceptedAnswer' => array(
				'@type' => 'Answer',
				'text'  => $faq['answer'],
			),
		);
	}

	$json = wp_json_encode(
		array(
			'@context'   => 'https://schema.org',
			'@type'      => 'FAQPage',
			'mainEntity' => $questions,
		),
		// Escaping < and > stops text such as "</script>" from ending the tag early.
		JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE
	);

	if ( $json ) {
		wp_print_inline_script_tag( $json, array( 'type' => 'application/ld+json' ) );
	}
}
add_action( 'wp_footer', 'fsfcb_print_schema' );
