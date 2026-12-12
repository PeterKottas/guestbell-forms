import React from 'react';
import { definePreview } from '@storybook/react-vite';
import addonDocs from '@storybook/addon-docs';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { theme } from './theme';
import '../src/scss/index.scss';
import './main.scss';

const withMuiTheme = (Story: React.ComponentType) => (
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <Story />
  </ThemeProvider>
);

const preview = definePreview({
  addons: [addonDocs()],
  decorators: [withMuiTheme],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },
  },
});

export default preview;
