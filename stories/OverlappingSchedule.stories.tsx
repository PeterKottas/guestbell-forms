import preview from '../.storybook/preview';
import { OverlappingSchedule } from './OverlappingSchedule';

const meta = preview.meta({
  title: 'Example/OverlappingSchedule',
  component: OverlappingSchedule,
  tags: ['autodocs'],
});

export const Default = meta.story({});
