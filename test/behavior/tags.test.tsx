import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, act, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectButtonDisabled, expectButtonEnabled } from '../helpers';

import Form from '../../src/form';
import Submit from '../../src/components/submit';
import { Tags, type Tag, type TagsHandle, type TagsProps } from '../../src/components/tags';

const submitButton = () => screen.getByRole('button', { name: 'Save' });

const existing: Tag[] = [
  { id: 1, name: 'Apple' },
  { id: 2, name: 'Apricot' },
  { id: 3, name: 'Banana' },
];

const ControlledTags = (
  props: Omit<TagsProps, 'tags' | 'onTagsChanged'> & {
    initialTags?: Tag[];
    onTagsChangedSpy?: (tags: Tag[]) => void;
  }
) => {
  const { initialTags = [], onTagsChangedSpy, ...rest } = props;
  const [tags, setTags] = React.useState(initialTags);
  return (
    <Tags
      {...rest}
      tags={tags}
      onTagsChanged={(next) => {
        setTags(next);
        onTagsChangedSpy?.(next);
      }}
    />
  );
};

const suggestionsRoot = () => document.querySelector('.tags-input__suggestions') as HTMLElement | null;

describe('Tags', () => {
  it('renders selected tags on the tags-input root', () => {
    const { container } = render(
      <Tags label="Labels" tags={[{ id: 1, name: 'Alpha' }]} existingTags={[]} onTagsChanged={() => {}} />
    );
    const root = container.querySelector('.input__base.tags-input')!;
    expect(root).toHaveClass('tags-input', 'validation__success');
    expect(root.querySelector('.tags-input__tag')).toHaveTextContent('Alpha');
  });

  it('default filterExistingTags matches tag.name even when getName differs', async () => {
    // v3 quirk: default filterExistingTags reads tag.name, not getName (Tags.tsx:149-150).
    type Named = { code: number; title: string };
    const user = userEvent.setup();
    render(
      <Tags<number, Named>
        label="Codes"
        tags={[]}
        existingTags={[{ code: 2, title: 'Two' }]}
        getName={(t) => t.title}
        getTagId={(t) => t.code}
        onTagsChanged={() => {}}
      />
    );
    await user.click(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 't');
    expect(within(suggestionsRoot()!).getByText('No existing tags...')).toBeInTheDocument();
  });

  it('uses getName for tag labels and suggestion rows', async () => {
    type Named = { code: number; title: string };
    const user = userEvent.setup();
    render(
      <Tags<number, Named>
        label="Codes"
        tags={[{ code: 1, title: 'One' }]}
        existingTags={[
          { code: 2, title: 'Two' },
          { code: 3, title: 'Three' },
        ]}
        getName={(t) => t.title}
        getTagId={(t) => t.code}
        filterExistingTags={(text, tags) => tags.filter((t) => t.title.toLowerCase().startsWith(text))}
        onTagsChanged={() => {}}
      />
    );
    expect(screen.getByText('One')).toBeInTheDocument();
    await user.click(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 't');
    const list = suggestionsRoot();
    expect(list).not.toBeNull();
    expect(within(list!).getByRole('button', { name: 'Two' })).toBeInTheDocument();
  });

  it('removes a tag when its remove control is clicked', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <ControlledTags
        label="Labels"
        initialTags={[
          { id: 1, name: 'Keep' },
          { id: 2, name: 'Drop' },
        ]}
        existingTags={existing}
        onTagsChangedSpy={spy}
      />
    );
    const tags = container.querySelectorAll('.tags-input__tag');
    await user.click(tags[1].querySelector('.tags-input__tag__removeButton') as HTMLElement);
    expect(spy).toHaveBeenLastCalledWith([{ id: 1, name: 'Keep' }]);
  });

  it('filters synchronous existingTags as the user types', async () => {
    const user = userEvent.setup();
    render(<ControlledTags label="Fruit" existingTags={existing} />);
    await user.click(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'ap');
    const list = suggestionsRoot()!;
    expect(within(list).getByRole('button', { name: 'Apple' })).toBeInTheDocument();
    expect(within(list).getByRole('button', { name: 'Apricot' })).toBeInTheDocument();
    expect(within(list).queryByRole('button', { name: 'Banana' })).toBeNull();
  });

  it('debounces fetchExistingTags and shows fetched suggestions', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fetchExistingTags = vi.fn().mockResolvedValue([{ id: 10, name: 'Fetched' }]);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <ControlledTags
        label="Remote"
        fetchExistingTags={fetchExistingTags}
        fetchExistingTagsDebounceMs={300}
        fetchExistingTagsDebounceLeading={false}
        fetchExistingTagsDebounceTrailing={true}
      />
    );
    await user.click(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'fe');
    expect(fetchExistingTags).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(300);
    });
    await waitFor(() => expect(fetchExistingTags).toHaveBeenCalledWith('fe', []));
    await waitFor(() =>
      expect(within(suggestionsRoot()!).getByRole('button', { name: 'Fetched' })).toBeInTheDocument()
    );
    vi.useRealTimers();
  });

  it('cancels debounced fetch on unmount', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fetchExistingTags = vi.fn().mockResolvedValue([{ id: 1, name: 'Late' }]);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { unmount } = render(
      <ControlledTags
        label="Remote"
        fetchExistingTags={fetchExistingTags}
        fetchExistingTagsDebounceMs={300}
        fetchExistingTagsDebounceLeading={false}
        fetchExistingTagsDebounceTrailing={true}
      />
    );
    await user.click(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'ab');
    unmount();
    await act(async () => {
      vi.advanceTimersByTime(500);
    });
    expect(fetchExistingTags).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('ignores stale fetch results when a newer request is in flight', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let resolveSlow: (tags: Tag[]) => void = () => {};
    const fetchExistingTags = vi.fn((text: string) => {
      if (text === 'a') {
        return new Promise<Tag[]>((resolve) => {
          resolveSlow = resolve;
        });
      }
      return Promise.resolve([{ id: 2, name: 'ab-fetched' }]);
    });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <ControlledTags
        label="Remote"
        fetchExistingTags={fetchExistingTags}
        fetchExistingTagsDebounceMs={100}
        fetchExistingTagsDebounceLeading={false}
        fetchExistingTagsDebounceTrailing={true}
        minLettersToFetch={0}
      />
    );
    const input = screen.getByRole('textbox');
    await user.click(input);
    await user.type(input, 'a');
    await act(async () => {
      vi.advanceTimersByTime(100);
    });
    await user.clear(input);
    await user.type(input, 'ab');
    await act(async () => {
      vi.advanceTimersByTime(100);
    });
    await waitFor(() =>
      expect(within(suggestionsRoot()!).getByRole('button', { name: 'ab-fetched' })).toBeInTheDocument()
    );
    await act(async () => {
      resolveSlow([{ id: 1, name: 'Stale' }]);
    });
    expect(within(suggestionsRoot()!).queryByRole('button', { name: 'Stale' })).toBeNull();
    vi.useRealTimers();
  });

  it('calls onTagsChanged when a suggestion is picked', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    render(<ControlledTags label="Fruit" existingTags={existing} onTagsChangedSpy={spy} />);
    await user.click(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'Ban');
    await user.click(within(suggestionsRoot()!).getByRole('button', { name: 'Banana' }));
    expect(spy).toHaveBeenLastCalledWith([{ id: 3, name: 'Banana' }]);
  });

  it('creates a tag on Enter when allowNew is set', async () => {
    const onNewTagAdded = vi.fn().mockResolvedValue({ id: 99, name: 'Custom' });
    const spy = vi.fn();
    const user = userEvent.setup();
    render(<ControlledTags label="New" allowNew onNewTagAdded={onNewTagAdded} onTagsChangedSpy={spy} />);
    await user.click(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'Custom{Enter}');
    await waitFor(() => expect(onNewTagAdded).toHaveBeenCalledWith('Custom'));
    expect(spy).toHaveBeenLastCalledWith([{ id: 99, name: 'Custom' }]);
  });

  it('clears the text input after picking when clearInputAfterPick is set', async () => {
    const user = userEvent.setup();
    render(<ControlledTags label="Fruit" clearInputAfterPick existingTags={existing} />);
    const input = screen.getByRole('textbox');
    await user.click(input);
    await user.type(input, 'Banana');
    await user.click(within(suggestionsRoot()!).getByRole('button', { name: 'Banana' }));
    await waitFor(() => expect(screen.getByText('Banana', { selector: '.tags-input__tag' })).toBeInTheDocument());
    expect(input).toHaveValue('');
  });

  it('clears the text input after creating a tag with Enter', async () => {
    const user = userEvent.setup();
    render(<ControlledTags label="New" allowNew onNewTagAdded={(name) => Promise.resolve({ id: 7, name })} />);
    const input = screen.getByRole('textbox');
    await user.click(input);
    await user.type(input, 'Fresh{Enter}');
    await waitFor(() => expect(screen.getByText('Fresh', { selector: '.tags-input__tag' })).toBeInTheDocument());
    expect(input).toHaveValue('');
  });

  it('closes suggestions after pick when closeSuggestionsAfterPick is true', async () => {
    const user = userEvent.setup();
    render(<ControlledTags label="Fruit" closeSuggestionsAfterPick existingTags={existing} />);
    await user.click(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'Ban');
    await user.click(within(suggestionsRoot()!).getByRole('button', { name: 'Banana' }));
    expect(suggestionsRoot()).toBeNull();
  });

  it('closes suggestions after creating a tag when closeSuggestionsAfterCreate is true', async () => {
    const user = userEvent.setup();
    render(
      <ControlledTags
        label="New"
        allowNew
        closeSuggestionsAfterCreate
        onNewTagAdded={(name) => Promise.resolve({ id: 5, name })}
      />
    );
    await user.click(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'Fresh');
    await user.click(within(suggestionsRoot()!).getByRole('button', { name: /Add new/i }));
    await waitFor(() => expect(suggestionsRoot()).toBeNull());
  });

  it('hides the text input once maxTags is reached', () => {
    render(
      <Tags
        label="Limited"
        maxTags={2}
        tags={[
          { id: 1, name: 'One' },
          { id: 2, name: 'Two' },
        ]}
        onTagsChanged={() => {}}
      />
    );
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText('One')).toBeInTheDocument();
    expect(screen.getByText('Two')).toBeInTheDocument();
  });

  it('shows maxTagsSurpassedError when more tags are supplied than maxTags', () => {
    const { container } = render(
      <Tags
        label="Limited"
        maxTags={1}
        defaultTouched
        tags={[
          { id: 1, name: 'One' },
          { id: 2, name: 'Two' },
        ]}
        onTagsChanged={() => {}}
      />
    );
    expect(container.querySelector('.validation__item')).toHaveTextContent('Maximum number of tags surpassed');
  });

  it('shows valueNotAddedError after blur when text remains and allowNew is on', async () => {
    const user = userEvent.setup();
    render(
      <>
        <ControlledTags label="Draft" allowNew />
        <button type="button">outside</button>
      </>
    );
    await user.click(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'orphan');
    await user.click(screen.getByRole('button', { name: 'outside' }));
    await waitFor(() => expect(screen.getByText('You forgot to add tag')).toBeInTheDocument());
  });

  it('blocks Submit while required and no tags are selected', async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <ControlledTags label="Tags" required existingTags={existing} />
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonDisabled(submitButton());
    await user.click(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'App');
    await user.click(within(suggestionsRoot()!).getByRole('button', { name: 'Apple' }));
    expectButtonEnabled(submitButton());
  });

  it('does not block Submit when ignoreContext is set on Tags', () => {
    render(
      <Form>
        <ControlledTags label="Tags" required ignoreContext existingTags={existing} />
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonEnabled(submitButton());
  });

  it('readOnly shows tags without remove buttons or a text input', () => {
    const { container } = render(
      <Tags label="Locked" readOnly tags={[{ id: 1, name: 'Fixed' }]} onTagsChanged={() => {}} />
    );
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(container.querySelector('.tags-input--readOnly')).not.toBeNull();
    expect(container.querySelector('.tags-input__tag__removeButton')).toBeNull();
    expect(screen.getByText('Fixed')).toBeInTheDocument();
  });

  it('forwards disabled to the inner text field', () => {
    render(<ControlledTags label="Off" disabled />);
    expect(screen.getByRole('textbox')).toBeDisabled();
  });

  it('preselects suggestions with arrow keys and confirms with Enter', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    render(<ControlledTags label="Fruit" existingTags={existing} onTagsChangedSpy={spy} />);
    await user.click(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'ap');
    await user.keyboard('{ArrowDown}');
    expect(within(suggestionsRoot()!).getByRole('button', { name: 'Apple' })).toHaveClass(
      'tags-input__suggestion--preselected'
    );
    await user.keyboard('{Enter}');
    expect(spy).toHaveBeenLastCalledWith([{ id: 1, name: 'Apple' }]);
  });

  it('closes suggestions on Tab', async () => {
    const user = userEvent.setup();
    render(<ControlledTags label="Fruit" existingTags={existing} />);
    await user.click(screen.getByRole('textbox'));
    expect(suggestionsRoot()).not.toBeNull();
    await user.keyboard('{Tab}');
    expect(suggestionsRoot()).toBeNull();
  });

  it('closes suggestions on mousedown outside the control', async () => {
    const user = userEvent.setup();
    render(
      <>
        <ControlledTags label="Fruit" existingTags={existing} />
        <button type="button">away</button>
      </>
    );
    await user.click(screen.getByRole('textbox'));
    expect(suggestionsRoot()).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'away' }));
    expect(suggestionsRoot()).toBeNull();
  });

  it('focus() on the ref focuses the text input', () => {
    const ref = React.createRef<TagsHandle>();
    render(<Tags<number, Tag> ref={ref} label="Ref" tags={[]} existingTags={[]} onTagsChanged={() => {}} />);
    act(() => {
      ref.current?.focus();
    });
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('shows waiting-for-input text until minLettersToFetch is met', async () => {
    const user = userEvent.setup();
    render(<ControlledTags label="Slow" minLettersToFetch={3} existingTags={existing} />);
    await user.click(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'ap');
    expect(within(suggestionsRoot()!).getByText('Waiting for more input...')).toBeInTheDocument();
  });
});
