<?php
/**
 * Plugin Name:       FAQ Schema for Core Blocks
 * Description:       Adds FAQPage structured data (JSON-LD) to the core Accordion and Details blocks.
 * Version:           1.0.0
 * Requires at least: 6.9
 * Requires PHP:      7.4
 * Author:            Khadija Janaliyeva
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       faq-schema-for-core-blocks
 *
 * @package FaqSchemaForCoreBlocks
 */

defined( 'ABSPATH' ) || exit;

define( 'FSFCB_FILE', __FILE__ );
define( 'FSFCB_PATH', plugin_dir_path( __FILE__ ) );

require_once FSFCB_PATH . 'includes/attributes.php';
require_once FSFCB_PATH . 'includes/editor.php';
require_once FSFCB_PATH . 'includes/extract.php';
require_once FSFCB_PATH . 'includes/schema.php';
