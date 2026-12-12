import preview from '../.storybook/preview';
import { Schedule } from './Schedule';

const meta = preview.meta({
  title: 'Example/Schedule',
  component: Schedule,
  tags: ['autodocs'],
});

export const Default = meta.story({});
