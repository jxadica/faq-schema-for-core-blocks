/**
 * WordPress dependencies
 */
import { InspectorControls } from '@wordpress/block-editor';
import { PanelBody, ToggleControl } from '@wordpress/components';
import { createHigherOrderComponent } from '@wordpress/compose';
import { addFilter } from '@wordpress/hooks';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { SUPPORTED_BLOCKS } from './constants';

/**
 * Adds the "FAQ Schema" sidebar panel to the Accordion and Details blocks.
 */
const withFaqSchemaControl = createHigherOrderComponent(
	( BlockEdit ) => ( props ) => {
		const { name, attributes, setAttributes } = props;

		if ( ! SUPPORTED_BLOCKS.includes( name ) ) {
			return <BlockEdit { ...props } />;
		}

		return (
			<>
				<BlockEdit { ...props } />
				<InspectorControls>
					<PanelBody
						title={ __(
							'FAQ Schema',
							'faq-schema-for-core-blocks'
						) }
					>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Output as FAQ schema',
								'faq-schema-for-core-blocks'
							) }
							help={ __(
								'Adds FAQPage structured data for these questions and answers.',
								'faq-schema-for-core-blocks'
							) }
							checked={ !! attributes.faqSchema }
							onChange={ ( faqSchema ) =>
								setAttributes( { faqSchema } )
							}
						/>
					</PanelBody>
				</InspectorControls>
			</>
		);
	},
	'withFaqSchemaControl'
);

addFilter(
	'editor.BlockEdit',
	'faq-schema-for-core-blocks/add-inspector-control',
	withFaqSchemaControl
);
