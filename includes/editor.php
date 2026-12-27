<?php
/**
 * Editor assets.
 *
 * @package FaqSchemaForCoreBlocks
 */

defined( 'ABSPATH' ) || exit;

/**
 * Loads the built script in the block editor only.
 */
function fsfcb_enqueue_editor_assets() {
	$asset_file = FSFCB_PATH . 'build/index.asset.php';

	// The build folder is missing until `npm run build` has been run.
	if ( ! is_readable( $asset_file ) ) {
		return;
	}

	$asset = require $asset_file;

	wp_enqueue_script(
		'fsfcb-editor',
		plugins_url( 'build/index.js', FSFCB_FILE ),
		$asset['dependencies'],
		$asset['version'],
		true
	);

	wp_set_script_translations( 'fsfcb-editor', 'faq-schema-for-core-blocks' );
}
add_action( 'enqueue_block_editor_assets', 'fsfcb_enqueue_editor_assets' );
