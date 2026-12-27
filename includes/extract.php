<?php
/**
 * Reads questions and answers from the HTML of a rendered block.
 *
 * Both core blocks keep their text in the markup, not in block attributes, so
 * the HTML is parsed with WordPress's own HTML API.
 *
 * @package FaqSchemaForCoreBlocks
 */

defined( 'ABSPATH' ) || exit;

/**
 * Gets the question and answer pairs from a rendered Accordion or Details block.
 *
 * Blocks nested inside an answer are read as part of that answer's text.
 *
 * @param string $html       Rendered block HTML.
 * @param string $block_name Either core/accordion or core/details.
 * @return array[] List of arrays with 'question' and 'answer' keys.
 */
function fsfcb_extract_faqs( $html, $block_name ) {
	$processor = WP_HTML_Processor::create_fragment( $html );

	if ( ! $processor ) {
		return array();
	}

	$faqs = 'core/details' === $block_name
		? fsfcb_extract_details( $processor )
		: fsfcb_extract_accordion( $processor );

	// The parser stops on markup it cannot handle. Partial text would be wrong.
	if ( null !== $processor->get_last_error() ) {
		return array();
	}

	// A pair is only valid when both halves have text.
	return array_values(
		array_filter(
			$faqs,
			static function ( $faq ) {
				return '' !== $faq['question'] && '' !== $faq['answer'];
			}
		)
	);
}

/**
 * Reads every item of an Accordion block.
 *
 * @param WP_HTML_Processor $processor Parser positioned before the block.
 * @return array[] Question and answer pairs.
 */
function fsfcb_extract_accordion( $processor ) {
	$faqs     = array();
	$question = '';

	while ( $processor->next_tag() ) {
		if ( $processor->has_class( 'wp-block-accordion-heading__toggle-title' ) ) {
			$question = fsfcb_read_text( $processor, $processor->get_current_depth() );
		} elseif ( $processor->has_class( 'wp-block-accordion-panel' ) ) {
			// Reading the whole panel also skips over any accordion nested in it.
			$faqs[]   = array(
				'question' => $question,
				'answer'   => fsfcb_read_text( $processor, $processor->get_current_depth() ),
			);
			$question = '';
		}
	}

	return $faqs;
}

/**
 * Reads a Details block: the summary is the question, the rest is the answer.
 *
 * @param WP_HTML_Processor $processor Parser positioned before the block.
 * @return array[] One question and answer pair, or none.
 */
function fsfcb_extract_details( $processor ) {
	if ( ! $processor->next_tag( 'DETAILS' ) ) {
		return array();
	}

	$details_depth = $processor->get_current_depth();

	if ( ! $processor->next_tag( 'SUMMARY' ) ) {
		return array();
	}

	$question = fsfcb_read_text( $processor, $processor->get_current_depth() );

	// The block can save the word "Details" when the author leaves the summary empty.
	if ( 'Details' === $question ) {
		return array();
	}

	return array(
		array(
			'question' => $question,
			'answer'   => fsfcb_read_text( $processor, $details_depth ),
		),
	);
}

/**
 * Collects plain text until the parser leaves the element at the given depth.
 *
 * @param WP_HTML_Processor $processor Parser inside the element.
 * @param int               $depth     Nesting depth of the element.
 * @return string Text without HTML, shortcodes or repeated whitespace.
 */
function fsfcb_read_text( $processor, $depth ) {
	// Tags that separate words visually, unlike inline tags such as <strong>.
	$breaking_tags = array( 'BLOCKQUOTE', 'BR', 'DD', 'DETAILS', 'DIV', 'DT', 'FIGCAPTION', 'FIGURE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HR', 'LI', 'OL', 'P', 'PRE', 'SUMMARY', 'TABLE', 'TD', 'TH', 'TR', 'UL' );
	$text          = '';

	while ( $processor->next_token() && $processor->get_current_depth() >= $depth ) {
		if ( '#text' === $processor->get_token_type() ) {
			$text .= $processor->get_modifiable_text();
		} elseif ( 'true' === $processor->get_attribute( 'aria-hidden' ) && $processor->expects_closer() ) {
			// Decoration such as the Accordion's "+" icon: read past it and drop it.
			fsfcb_read_text( $processor, $processor->get_current_depth() );
		} elseif ( in_array( $processor->get_tag(), $breaking_tags, true ) ) {
			$text .= ' ';
		}
	}

	// Shortcodes run after blocks render, so their raw tags are still here.
	$text = strip_shortcodes( $text );

	return trim( (string) preg_replace( '/[\s\x{00A0}]+/u', ' ', $text ) );
}
