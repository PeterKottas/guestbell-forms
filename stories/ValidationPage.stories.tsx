import preview from '../.storybook/preview';
import { ValidationPage } from './ValidationPage';

const meta = preview.meta({
  title: 'Example/Validation',
  component: ValidationPage,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
});

export const Default = meta.story({});
