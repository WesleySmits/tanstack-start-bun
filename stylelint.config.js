import base from '@wesley/quality/stylelint';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const orderFile = fileURLToPath(new URL('./src/styles/layers.css', import.meta.url));
const order = readFileSync(orderFile, 'utf8').trim();
const layerNames = order.slice('@layer '.length, -1).split(', ');
const contract = (allowedLayers, extra = {}) => ({ order, orderFile, allowedLayers, ...extra });
const allowRawColors = { 'color-named': null, 'color-no-hex': null, 'function-disallowed-list': null };

export default {
  ...base,
  plugins: [...base.plugins, fileURLToPath(import.meta.resolve('@wesley/quality/css-layers'))],
  rules: {
    ...base.rules,
    'rule-nesting-at-rule-required-list': ['layer'],
    'layer-name-pattern': `^(${layerNames.join('|')})$`,
    'wesley/css-layers': contract([]),
  },
  overrides: [
    { files: ['src/components/**/*.css'], rules: { 'wesley/css-layers': contract(['components']) } },
    { files: ['src/styles/layers.css'], rules: { 'wesley/css-layers': contract([]) } },
    {
      files: ['src/styles/global.css'],
      rules: {
        'wesley/css-layers': contract(['reset', 'tokens', 'base'], { imports: ['./tokens.css', './theme.css'] }),
        'defensive-css/require-pure-selectors': [
          true,
          { ignoreElements: ['*', 'html', 'body', 'button', 'input', 'textarea'] },
        ],
      },
    },
    { files: ['src/styles/tokens.css'], rules: { ...allowRawColors, 'wesley/css-layers': contract(['tokens']) } },
    {
      files: ['src/styles/theme.css'],
      rules: {
        ...allowRawColors,
        'wesley/css-layers': contract(['theme']),
        'defensive-css/require-pure-selectors': null,
      },
    },
    { files: ['src/styles/utilities.css'], rules: { 'wesley/css-layers': contract(['utilities']) } },
    {
      files: ['src/components/{templates,pages}/**/*.css', 'src/styles/app*.css'],
      rules: { 'wesley/css-layers': contract(['components', 'app']) },
    },
    { files: ['src/components/templates/FeedbackLayout.module.css'], rules: allowRawColors },
    {
      files: ['.storybook/docs.css'],
      rules: {
        'wesley/css-layers': contract(['app'], { important: [{ selector: '.sbdocs-wrapper', property: 'padding' }] }),
      },
    },
  ],
};
