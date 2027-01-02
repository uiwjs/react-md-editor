/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import MDEditor, { commands } from '../core/src';
// TODO add tests for command remove prefix/suffix on 2nd click

it('MDEditor commands bold', async () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('title');
    return (
      <MDEditor
        value={value}
        textareaProps={{ title: 'test' }}
        onChange={(value) => {
          setValue(value || '');
        }}
      />
    );
  };
  render(<MyComponent />);
  const btn = screen.getByTitle('Add bold text (ctrl + b)');
  btn.focus();
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  const inputNode = screen.getByTitle('test');
  expect(inputNode).toHaveValue('**title**');
});

it.each([
  ['- ', 'Add unordered list (ctrl + shift + u)'],
  ['> ', 'Insert a quote (ctrl + q)'],
])('keeps the text selected when "%s" is added after two empty lines', (marker, title) => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('intro\n\n\nitem');
    return <MDEditor value={value} textareaProps={{ title: 'test' }} onChange={(value) => setValue(value || '')} />;
  };
  render(<MyComponent />);
  const input = screen.getByTitle<HTMLTextAreaElement>('test');
  input.setSelectionRange(8, 12);
  fireEvent.click(screen.getByTitle(title));
  expect(input).toHaveValue(`intro\n\n\n${marker}item`);
  expect(input.value.slice(input.selectionStart, input.selectionEnd)).toBe(`${marker}item`);
});

it('MDEditor commands italic', async () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('title');
    return (
      <MDEditor
        value={value}
        textareaProps={{ title: 'test' }}
        onChange={(value) => {
          setValue(value || '');
        }}
      />
    );
  };
  render(<MyComponent />);
  const btn = screen.getByTitle('Add italic text (ctrl + i)');
  btn.focus();
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  const inputNode = screen.getByTitle('test');
  expect(inputNode).toHaveValue('*title*');
});

it('MDEditor commands bold then italic keeps bold markers', async () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('title');
    return (
      <MDEditor
        value={value}
        textareaProps={{ title: 'test' }}
        onChange={(value) => {
          setValue(value || '');
        }}
      />
    );
  };
  render(<MyComponent />);
  fireEvent(
    screen.getByTitle('Add bold text (ctrl + b)'),
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  expect(screen.getByTitle('test')).toHaveValue('**title**');
  fireEvent(
    screen.getByTitle('Add italic text (ctrl + i)'),
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  expect(screen.getByTitle('test')).toHaveValue('***title***');
});

it('MDEditor commands italic inside a bold highlight keeps bold markers', async () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('**title**');
    return (
      <MDEditor
        value={value}
        textareaProps={{ title: 'test' }}
        onChange={(value) => {
          setValue(value || '');
        }}
      />
    );
  };
  render(<MyComponent />);
  const inputNode = screen.getByTitle<HTMLTextAreaElement>('test');
  inputNode.setSelectionRange(2, 7);
  fireEvent(
    screen.getByTitle('Add italic text (ctrl + i)'),
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  expect(inputNode).toHaveValue('***title***');
});

it('MDEditor commands code', async () => {
  const handleChange = jest.fn((value) => value);
  render(<MDEditor value={`He llo \nWold!`} textareaProps={{ title: 'test' }} onChange={handleChange} />);
  const input = screen.getByTitle<HTMLInputElement>('test');
  input.setSelectionRange(0, 5);
  const btn = screen.getByLabelText('Insert code (ctrl + j)');
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  expect(handleChange).toHaveReturnedWith('`He ll`o \nWold!');
});

it.each([
  ['a`b', '``a`b``'],
  ['a``b', '```a``b```'],
  ['`leading', '`` `leading ``'],
  ['trailing`', '`` trailing` ``'],
])('toggles inline code containing backticks: %s', (source, wrapped) => {
  const Editor = () => {
    const [value, setValue] = React.useState(source);
    return <MDEditor value={value} textareaProps={{ title: 'test' }} onChange={(text) => setValue(text || '')} />;
  };
  render(<Editor />);
  const input = screen.getByTitle<HTMLTextAreaElement>('test');
  const button = screen.getByLabelText('Insert code (ctrl + j)');
  input.setSelectionRange(0, source.length);
  fireEvent.click(button);
  expect(input).toHaveValue(wrapped);
  fireEvent.click(button);
  expect(input).toHaveValue(source);
});

it('MDEditor commands selectOptions code', async () => {
  const handleChange = jest.fn((value) => value);
  render(<MDEditor value={`Hello\nWold!`} textareaProps={{ title: 'test' }} onChange={handleChange} />);
  const input = screen.getByTitle<HTMLInputElement>('test');
  input.setSelectionRange(0, 11);
  const btn = screen.getByLabelText('Insert code (ctrl + j)');
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  expect(handleChange).toHaveReturnedWith('```\nHello\nWold!\n```');
});

it('MDEditor commands code `ctrlcmd+j`', async () => {
  const handleChange = jest.fn((value) => value);
  render(<MDEditor value={`Hello`} textareaProps={{ title: 'test' }} onChange={handleChange} />);
  const input = screen.getByTitle('test');
  fireEvent.keyDown(input, { key: 'J', code: 'KeyJ', ctrlKey: true, shiftKey: true });
  expect(handleChange).toHaveReturnedWith('```\nHello\n```');
});

it.each([
  ['before', [commands.codeBlock, commands.code]],
  ['after', [commands.code, commands.codeBlock]],
])('MDEditor commands `ctrlcmd+shift+j` inserts a code block when it is listed %s code', (_name, list) => {
  const handleChange = jest.fn();
  render(<MDEditor value="Hello" commands={list} textareaProps={{ title: 'test' }} onChange={handleChange} />);
  fireEvent.keyDown(screen.getByTitle('test'), { key: 'J', code: 'KeyJ', ctrlKey: true, shiftKey: true });
  expect(handleChange.mock.calls[0][0]).toBe('```\nHello\n```');
});

it('MDEditor commands quote', async () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('title');
    return (
      <MDEditor
        value={value}
        textareaProps={{ title: 'test' }}
        onChange={(value) => {
          setValue(value || '');
        }}
      />
    );
  };
  render(<MyComponent />);
  const btn = screen.getByLabelText('Insert a quote (ctrl + q)');
  btn.focus();
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  const inputNode = screen.getByTitle('test');
  expect(inputNode).toHaveValue('> title');
});

it.each([
  ['a quote between two lines', 'before\n> title\nafter', 'before\ntitle\nafter'],
  ['a quote with empty lines around it', 'before\n\n> title\n\nafter', 'before\n\ntitle\n\nafter'],
])('MDEditor commands quote keeps the lines around it when it removes %s', (_, initial, expected) => {
  const MyComponent = () => {
    const [value, setValue] = React.useState(initial);
    return <MDEditor value={value} textareaProps={{ title: 'test' }} onChange={(value) => setValue(value || '')} />;
  };
  render(<MyComponent />);
  const input = screen.getByTitle<HTMLTextAreaElement>('test');
  const start = initial.indexOf('> title');
  input.setSelectionRange(start, start + '> title'.length);
  fireEvent.click(screen.getByLabelText('Insert a quote (ctrl + q)'));
  expect(input).toHaveValue(expected);
  expect(input.value.slice(input.selectionStart, input.selectionEnd)).toBe('title');
});

it('MDEditor commands HR', async () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('title');
    return (
      <MDEditor
        value={value}
        textareaProps={{ title: 'test' }}
        onChange={(value) => {
          setValue(value || '');
        }}
      />
    );
  };
  render(<MyComponent />);
  const btn = screen.getByLabelText('Insert HR (ctrl + h)');
  btn.focus();
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  const inputNode = screen.getByTitle('test');
  expect(inputNode).toHaveValue('\n\n---\ntitle');
});

it('MDEditor commands strikethrough text', async () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('title');
    return (
      <MDEditor
        value={value}
        textareaProps={{ title: 'test' }}
        onChange={(value) => {
          setValue(value || '');
        }}
      />
    );
  };
  render(<MyComponent />);
  const btn = screen.getByLabelText('Add strikethrough text (ctrl + shift + x)');
  btn.focus();
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  const inputNode = screen.getByTitle('test');
  expect(inputNode).toHaveValue('~~title~~');
});

it('MDEditor commands link', async () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('page');
    return (
      <MDEditor
        value={value}
        textareaProps={{ title: 'test' }}
        onChange={(value) => {
          setValue(value || '');
        }}
      />
    );
  };
  render(<MyComponent />);
  const btn = screen.getByLabelText('Add a link (ctrl + l)');
  btn.focus();
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  const inputNode = screen.getByTitle('test');
  expect(inputNode).toHaveValue('[page](url)');
});

it("MDEditor commands link ===''", async () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('');
    return (
      <MDEditor
        value={value}
        textareaProps={{ title: 'test' }}
        onChange={(value) => {
          setValue(value || '');
        }}
      />
    );
  };
  render(<MyComponent />);
  const btn = screen.getByLabelText('Add a link (ctrl + l)');
  btn.focus();
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  const inputNode = screen.getByTitle('test');
  expect(inputNode).toHaveValue('[title](url)');
});

it('MDEditor commands link link', async () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('https://example.com');
    return (
      <MDEditor
        value={value}
        textareaProps={{ title: 'test' }}
        onChange={(value) => {
          setValue(value || '');
        }}
      />
    );
  };
  render(<MyComponent />);
  const btn = screen.getByLabelText('Add a link (ctrl + l)');
  btn.focus();
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  const inputNode = screen.getByTitle('test');
  expect(inputNode).toHaveValue('[](https://example.com)');
});

it('MDEditor commands image', async () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('title');
    return (
      <MDEditor
        value={value}
        textareaProps={{ title: 'test' }}
        onChange={(value) => {
          setValue(value || '');
        }}
      />
    );
  };
  render(<MyComponent />);
  const btn = screen.getByLabelText('Add image (ctrl + k)');
  btn.focus();
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  const inputNode = screen.getByTitle('test');
  expect(inputNode).toHaveValue('![title]()');
});

it('MDEditor commands image link', async () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('https://example.com/image.png');
    return (
      <MDEditor
        value={value}
        textareaProps={{ title: 'test' }}
        onChange={(value) => {
          setValue(value || '');
        }}
      />
    );
  };
  render(<MyComponent />);
  const btn = screen.getByLabelText('Add image (ctrl + k)');
  btn.focus();
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  const inputNode = screen.getByTitle('test');
  expect(inputNode).toHaveValue('![image](https://example.com/image.png)');
});

it("MDEditor commands image === ''", async () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('');
    return (
      <MDEditor
        value={value}
        textareaProps={{ title: 'test' }}
        onChange={(value) => {
          setValue(value || '');
        }}
      />
    );
  };
  render(<MyComponent />);
  const btn = screen.getByLabelText('Add image (ctrl + k)');
  btn.focus();
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  const inputNode = screen.getByTitle('test');
  expect(inputNode).toHaveValue('![image](url)');
});

it('MDEditor commands Add unordered list', async () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('title');
    return (
      <MDEditor
        value={value}
        textareaProps={{ title: 'test' }}
        onChange={(value) => {
          setValue(value || '');
        }}
      />
    );
  };
  render(<MyComponent />);
  const btn = screen.getByLabelText('Add unordered list (ctrl + shift + u)');
  btn.focus();
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  const inputNode = screen.getByTitle('test');
  expect(inputNode).toHaveValue('- title');
});

it('MDEditor commands Add ordered list', async () => {
  const handleChange = jest.fn((value) => value);
  render(<MDEditor value="title" textareaProps={{ title: 'test' }} onChange={handleChange} />);
  const btn = screen.getByLabelText('Add ordered list (ctrl + shift + o)');
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  expect(handleChange).toHaveReturnedWith('1. title');
});

it('MDEditor commands Add checked list', async () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('title');
    return (
      <MDEditor
        value={value}
        textareaProps={{ title: 'test' }}
        onChange={(value) => {
          setValue(value || '');
        }}
      />
    );
  };
  render(<MyComponent />);
  const btn = screen.getByLabelText('Add checked list (ctrl + shift + c)');

  btn.focus();
  fireEvent(
    btn,
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    }),
  );
  const inputNode = screen.getByTitle('test');
  expect(inputNode).toHaveValue('- [ ] title');
});

it('MDEditor commands fullscreen', async () => {
  const handleChange = jest.fn((value) => value);
  await render(<MDEditor value="title" textareaProps={{ title: 'test' }} onChange={handleChange} />);
  const btn = screen.getByLabelText('Toggle fullscreen (ctrl + 0)');
  fireEvent(btn, new MouseEvent('click', { bubbles: true, cancelable: true }));
  expect(document.body.style).toMatchObject({
    overflow: 'hidden',
  });
  const input = screen.getByTitle('test');
  input.focus();
  expect(handleChange).not.toHaveReturned();
  // await fireEvent.keyDown(input, { key: 'Escape' });
  // await fireEvent.keyDown(input, { key: 'Escape' });
  userEvent.type(input, `{esc}`);
  userEvent.keyboard('{esc}');
  expect(document.body.style).toMatchObject({
    // overflow: 'visible',
    // 🚨🚨🚨🚨🚨🚨🚨🚨🚨 ??????????
    overflow: 'hidden',
  });
});

it('MDEditor commands comment `ctrlcmd+/`', async () => {
  const handleChange = jest.fn((value) => value);
  render(<MDEditor value={`Hello`} textareaProps={{ title: 'test' }} onChange={handleChange} />);
  const input = screen.getByTitle('test');
  fireEvent.keyDown(input, { key: '/', code: 'Slash', ctrlKey: true });
  expect(handleChange).toHaveReturnedWith('<!-- Hello -->');
});

it('MDEditor commands heading1 value === undefined', async () => {
  const handleChange = jest.fn((value) => value);
  render(<MDEditor onChange={handleChange} commands={[commands.heading1]} />);
  const btn = screen.getByLabelText('Insert Heading 1 (ctrl + 1)');
  fireEvent(btn, new MouseEvent('click', { bubbles: true, cancelable: true }));
  expect(handleChange).toHaveReturnedWith('# ');
});

it('MDEditor commands heading1 value === test', async () => {
  const handleChange = jest.fn((value) => value);
  render(
    <MDEditor
      value="test"
      textareaProps={{ title: 'textarea' }}
      onChange={handleChange}
      commands={[commands.heading1]}
    />,
  );
  const btn = screen.getByLabelText('Insert Heading 1 (ctrl + 1)');
  const input = screen.getByTitle<HTMLTextAreaElement>('textarea');
  input.setSelectionRange(2, 2);

  fireEvent(btn, new MouseEvent('click', { bubbles: true, cancelable: true }));
  expect(handleChange).toHaveReturnedWith('# test');
});

it('MDEditor commands heading2 value === undefined', async () => {
  const handleChange = jest.fn((value) => value);
  render(<MDEditor onChange={handleChange} textareaProps={{ title: 'test' }} commands={[commands.heading2]} />);
  const input = screen.getByTitle<HTMLInputElement>('test');
  input.setSelectionRange(0, 0);
  const btn = screen.getByLabelText('Insert Heading 2 (ctrl + 2)');
  fireEvent(btn, new MouseEvent('click', { bubbles: true, cancelable: true }));
  input.setSelectionRange(0, 0);
  expect(handleChange).toHaveReturnedWith('## ');
});

it('MDEditor commands heading2 value === test', async () => {
  const handleChange = jest.fn((value) => value);
  render(
    <MDEditor value="test" onChange={handleChange} textareaProps={{ title: 'test' }} commands={[commands.heading2]} />,
  );
  const input = screen.getByTitle<HTMLInputElement>('test');
  input.setSelectionRange(2, 2);
  const btn = screen.getByLabelText('Insert Heading 2 (ctrl + 2)');
  fireEvent(btn, new MouseEvent('click', { bubbles: true, cancelable: true }));
  expect(handleChange).toHaveReturnedWith('## test');
});

it('MDEditor commands heading3 value === undefined', async () => {
  const handleChange = jest.fn((value) => value);
  render(<MDEditor onChange={handleChange} commands={[commands.heading3]} />);
  const btn = screen.getByLabelText('Insert Heading 3 (ctrl + 3)');
  fireEvent(btn, new MouseEvent('click', { bubbles: true, cancelable: true }));
  expect(handleChange).toHaveReturnedWith('### ');
});

it('MDEditor commands heading3 value === test', async () => {
  const handleChange = jest.fn((value) => value);
  render(
    <MDEditor
      value="test"
      textareaProps={{ title: 'textarea' }}
      onChange={handleChange}
      commands={[commands.heading3]}
    />,
  );
  const btn = screen.getByLabelText('Insert Heading 3 (ctrl + 3)');
  const input = screen.getByTitle<HTMLInputElement>('textarea');
  input.setSelectionRange(2, 2);
  fireEvent(btn, new MouseEvent('click', { bubbles: true, cancelable: true }));
  expect(handleChange).toHaveReturnedWith('### test');
});

it('MDEditor commands heading4 value === undefined', async () => {
  const handleChange = jest.fn((value) => value);
  render(<MDEditor onChange={handleChange} commands={[commands.heading4]} />);
  const btn = screen.getByLabelText('Insert Heading 4 (ctrl + 4)');
  fireEvent(btn, new MouseEvent('click', { bubbles: true, cancelable: true }));
  expect(handleChange).toHaveReturnedWith('#### ');
});

it('MDEditor commands heading4 value === test', async () => {
  const handleChange = jest.fn((value) => value);
  render(
    <MDEditor
      value="test"
      textareaProps={{ title: 'textarea' }}
      onChange={handleChange}
      commands={[commands.title4]}
    />,
  );
  const btn = screen.getByLabelText('Insert Heading 4 (ctrl + 4)');
  const input = screen.getByTitle('textarea');
  (input as any).setSelectionRange(2, 2);
  fireEvent(btn, new MouseEvent('click', { bubbles: true, cancelable: true }));
  expect(handleChange).toHaveReturnedWith('#### test');
});

it('MDEditor commands heading5 value === undefined', async () => {
  const handleChange = jest.fn((value) => value);
  render(<MDEditor onChange={handleChange} commands={[commands.heading5]} />);
  const btn = screen.getByLabelText('Insert Heading 5 (ctrl + 5)');
  fireEvent(btn, new MouseEvent('click', { bubbles: true, cancelable: true }));
  expect(handleChange).toHaveReturnedWith('##### ');
});

it('MDEditor commands heading5 value === test', async () => {
  const handleChange = jest.fn((value) => value);
  render(
    <MDEditor
      value="test"
      textareaProps={{ title: 'textarea' }}
      onChange={handleChange}
      commands={[commands.heading5]}
    />,
  );
  const btn = screen.getByLabelText('Insert Heading 5 (ctrl + 5)');
  const input = screen.getByTitle<HTMLInputElement>('textarea');
  input.setSelectionRange(2, 2);
  fireEvent(btn, new MouseEvent('click', { bubbles: true, cancelable: true }));
  expect(handleChange).toHaveReturnedWith('##### test');
});

it('MDEditor commands heading6 value === undefined', async () => {
  const handleChange = jest.fn((value) => value);
  render(<MDEditor onChange={handleChange} commands={[commands.heading6]} />);
  const btn = screen.getByLabelText('Insert Heading 6 (ctrl + 6)');
  fireEvent(btn, new MouseEvent('click', { bubbles: true, cancelable: true }));
  expect(handleChange).toHaveReturnedWith('###### ');
});

it('MDEditor commands heading6 value === test', async () => {
  const handleChange = jest.fn((value) => value);
  render(
    <MDEditor
      value="test"
      textareaProps={{ title: 'textarea' }}
      onChange={handleChange}
      commands={[commands.title6]}
    />,
  );
  const btn = screen.getByLabelText('Insert Heading 6 (ctrl + 6)');
  const input = screen.getByTitle('textarea');
  (input as any).setSelectionRange(2, 2);
  fireEvent(btn, new MouseEvent('click', { bubbles: true, cancelable: true }));
  expect(handleChange).toHaveReturnedWith('###### test');
});

it('MDEditor commands bold keeps the text selected when the markers were selected', () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('abc **foo** def');
    return <MDEditor value={value} textareaProps={{ title: 'test' }} onChange={setValue} />;
  };
  render(<MyComponent />);
  const btn = screen.getByTitle('Add bold text (ctrl + b)');
  const input = screen.getByTitle<HTMLTextAreaElement>('test');
  input.setSelectionRange(4, 11);
  fireEvent.click(btn);
  expect(input).toHaveValue('abc foo def');
  expect([input.selectionStart, input.selectionEnd]).toEqual([4, 7]);
  fireEvent.click(btn);
  expect(input).toHaveValue('abc **foo** def');
});

it('MDEditor commands heading1 keeps the cursor on the line when the heading is removed', () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('# title\nlast line');
    return <MDEditor value={value} textareaProps={{ title: 'test' }} onChange={setValue} />;
  };
  render(<MyComponent />);
  const input = screen.getByTitle<HTMLTextAreaElement>('test');
  input.setSelectionRange(0, 0);
  fireEvent.keyDown(input, { key: '1', code: 'Digit1', ctrlKey: true });
  expect(input).toHaveValue('title\nlast line');
  expect([input.selectionStart, input.selectionEnd]).toEqual([0, 0]);
});

it('renders the popup of a custom command with the current state', () => {
  const MyComponent = () => {
    const [name, setName] = React.useState('');
    const custom = commands.group([], {
      name: 'custom',
      groupName: 'custom',
      buttonProps: { 'aria-label': 'Open popup' },
      children: () => <input title="name" value={name} onChange={(evn) => setName(evn.target.value)} />,
    });
    return <MDEditor value="" commands={[custom]} />;
  };
  render(<MyComponent />);
  fireEvent.click(screen.getByLabelText('Open popup'));
  const input = screen.getByTitle('name');
  fireEvent.change(input, { target: { value: 'abc' } });
  expect(input).toHaveValue('abc');
});

it.each([
  ['- ', 'Add unordered list (ctrl + shift + u)'],
  ['1. ', 'Add ordered list (ctrl + shift + o)'],
  ['- [ ] ', 'Add checked list (ctrl + shift + c)'],
  ['> ', 'Insert a quote (ctrl + q)'],
])('removes the marker "%s" when nothing is selected', (marker, title) => {
  const MyComponent = () => {
    const [value, setValue] = React.useState(`${marker}title`);
    return <MDEditor value={value} textareaProps={{ title: 'test' }} onChange={(value) => setValue(value || '')} />;
  };
  render(<MyComponent />);
  const input = screen.getByTitle<HTMLTextAreaElement>('test');
  input.setSelectionRange(marker.length + 2, marker.length + 2);
  fireEvent.click(screen.getByTitle(title));
  expect(input).toHaveValue('title');
});

it.each([
  ['one item', '1. first\n2. second', 14, 14, '1. first\nsecond'],
  ['selected items', '2. second\n3. third', 0, 18, 'second\nthird'],
  ['a number with two digits', '10. tenth', 6, 6, 'tenth'],
  ['caret in a later word', '2. second item', 12, 12, 'second item'],
  ['caret in a third word', '10. a long item', 13, 13, 'a long item'],
  ['caret in a middle list item', '1. first\n2. second item\n3. third', 20, 20, '1. first\nsecond item\n3. third'],
  ['caret after another marker', '2. second 2. item', 15, 15, 'second 2. item'],
  ['caret in the marker', '2. second item', 1, 1, 'second item'],
  ['caret in a later word with blank lines', 'intro\n\n2. second item\n\noutro', 19, 19, 'intro\nsecond item\noutro'],
  ['new items', 'first\nsecond', 0, 12, '1. first\n2. second'],
  ['a year', '2024 was good', 0, 13, '1. 2024 was good'],
])('orders a list or removes any number, %s', (_, before, start, end, after) => {
  const MyComponent = () => {
    const [value, setValue] = React.useState(before);
    return <MDEditor value={value} textareaProps={{ title: 'test' }} onChange={(value) => setValue(value || '')} />;
  };
  render(<MyComponent />);
  const input = screen.getByTitle<HTMLTextAreaElement>('test');
  input.setSelectionRange(start, end);
  fireEvent.click(screen.getByTitle('Add ordered list (ctrl + shift + o)'));
  expect(input).toHaveValue(after);
});

it('preserves the first-word selection and surrounding text when removing an ordered list marker', () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('intro\n\n2. second item\n\noutro');
    return <MDEditor value={value} textareaProps={{ title: 'test' }} onChange={(value) => setValue(value || '')} />;
  };
  render(<MyComponent />);
  const input = screen.getByTitle<HTMLTextAreaElement>('test');
  input.setSelectionRange(12, 12);
  fireEvent.click(screen.getByTitle('Add ordered list (ctrl + shift + o)'));
  expect(input).toHaveValue('intro\nsecond item\n\noutro');
  expect([input.selectionStart, input.selectionEnd]).toEqual([6, 12]);
});
