import preview from '../.storybook/preview';
import { Basic } from './Basic';

const meta = preview.meta({
  title: 'Example/Basic',
  component: Basic,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
});

export const Default = meta.story({});
