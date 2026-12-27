<?php
/**
 * Server-side registration of the faqSchema attribute.
 *
 * @package FaqSchemaForCoreBlocks
 */

defined( 'ABSPATH' ) || exit;

/**
 * Core blocks that can be marked as an FAQ.
 *
 * Keep in sync with SUPPORTED_BLOCKS in src/constants.js.
 *
 * @return string[] Block names.
 */
function fsfcb_get_supported_blocks() {
	return array( 'core/accordion', 'core/details' );
}

/**
 * Adds the faqSchema attribute when a supported block type is registered.
 *
 * @param array  $args       Block type arguments.
 * @param string $block_type Block name.
 * @return array Filtered arguments.
 */
function fsfcb_register_attribute( $args, $block_type ) {
	if ( ! in_array( $block_type, fsfcb_get_supported_blocks(), true ) ) {
		return $args;
	}

	if ( ! isset( $args['attributes'] ) ) {
		$args['attributes'] = array();
	}

	$args['attributes']['faqSchema'] = array(
		'type'    => 'boolean',
		'default' => false,
	);

	return $args;
}
add_filter( 'register_block_type_args', 'fsfcb_register_attribute', 10, 2 );
