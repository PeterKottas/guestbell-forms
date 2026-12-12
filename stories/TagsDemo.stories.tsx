import preview from '../.storybook/preview';
import { TagsDemo } from './TagsDemo';

const meta = preview.meta({
  title: 'Example/Tags',
  component: TagsDemo,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
});

export const Default = meta.story({});
