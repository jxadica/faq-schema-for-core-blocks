/**
 * WordPress dependencies
 */
import { addFilter } from '@wordpress/hooks';

/**
 * Internal dependencies
 */
import { SUPPORTED_BLOCKS } from './constants';

/**
 * Adds the faqSchema attribute to the supported core blocks.
 *
 * @param {Object} settings Block settings.
 * @param {string} name     Block name.
 * @return {Object} Filtered block settings.
 */
function addFaqSchemaAttribute( settings, name ) {
	if ( ! SUPPORTED_BLOCKS.includes( name ) ) {
		return settings;
	}

	return {
		...settings,
		attributes: {
			...settings.attributes,
			faqSchema: {
				type: 'boolean',
				default: false,
			},
		},
	};
}

addFilter(
	'blocks.registerBlockType',
	'faq-schema-for-core-blocks/add-attribute',
	addFaqSchemaAttribute
);
