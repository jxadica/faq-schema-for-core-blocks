const defaultConfig = require( '@wordpress/scripts/config/eslint.config.cjs' );

module.exports = [
	...defaultConfig,
	{
		settings: {
			// Provided by WordPress at runtime, so they are not installed here.
			'import/core-modules': [
				'@wordpress/block-editor',
				'@wordpress/components',
				'@wordpress/compose',
				'@wordpress/hooks',
				'@wordpress/i18n',
			],
		},
		rules: {
			'import/no-extraneous-dependencies': 'off',
		},
	},
];
