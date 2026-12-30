/**
 * @jest-environment jsdom
 */
/* eslint-disable jest/no-conditional-expect */
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { render, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import MDEditor, { type ICommand } from '../core/src';
import MDEditorCommon from '../core/src/index.common';
import MDEditorNoHighlight from '../core/src/index.nohighlight';

const modeEditors = [
  ['default', MDEditor],
  ['common', MDEditorCommon],
  ['nohighlight', MDEditorNoHighlight],
] as const;

// In your test setup file
// @ts-ignore
// globalThis.IS_REACT_ACT_ENVIRONMENT = true;

it('MDEditor', () => {
  const component = TestRenderer.create(<MDEditor value="**Hello world!!!**" />);
  let tree = component.toJSON();
  if (tree && !Array.isArray(tree)) {
    expect(tree.type).toEqual('div');
    expect(tree.props.className).toEqual('wmde-markdown-var w-md-editor w-md-editor-show-live');
    expect(tree.props.style).toMatchObject({
      height: 200,
    });
  }
});

it('accepts a React state setter as onChange', () => {
  const MyComponent = () => {
    const [value, setValue] = React.useState('**Hello world!!!**');
    return (
      <>
        <MDEditor value={value} textareaProps={{ title: 'test' }} onChange={setValue} />
        <output data-testid="markdown-value">{value}</output>
      </>
    );
  };
  render(<MyComponent />);
  const textarea = screen.getByTitle('test');
  const markdown = screen.getByTestId('markdown-value');
  fireEvent.change(textarea, { target: { value: '# title' } });
  expect(markdown.textContent).toBe('# title');
  fireEvent.change(textarea, { target: { value: '' } });
  expect(markdown.textContent).toBe('');
});

it('renders the toolbar with the current components', () => {
  const MyComponent = () => {
    const [count, setCount] = React.useState(0);
    return (
      <>
        <button onClick={() => setCount(count + 1)}>Add</button>
        <MDEditor
          value=""
          components={{ toolbar: (command) => (command.name === 'bold' ? <b title="count">{count}</b> : null) }}
        />
      </>
    );
  };
  render(<MyComponent />);
  expect(screen.getByTitle('count')).toHaveTextContent('0');
  fireEvent.click(screen.getByText('Add'));
  expect(screen.getByTitle('count')).toHaveTextContent('1');
});

it('prefers the render of a command to components.toolbar', () => {
  const bold: ICommand = { name: 'bold', keyCommand: 'bold' };
  const custom: ICommand = { name: 'custom', keyCommand: 'custom', render: () => <b title="custom">from the command</b> };
  render(
    <MDEditor
      value=""
      commands={[custom, bold]}
      components={{ toolbar: (command) => <i title={command.name}>from the toolbar</i> }}
    />,
  );
  expect(screen.getByTitle('custom')).toHaveTextContent('from the command');
  expect(screen.getByTitle('bold')).toHaveTextContent('from the toolbar');
});

it('filters the toolbar with the current commandsFilter', () => {
  const hide = (name: string) => (command: ICommand) => (command.keyCommand === name ? false : command);
  const { rerender } = render(<MDEditor value="" commandsFilter={hide('bold')} />);
  expect(screen.queryByTitle(/^Add bold text/)).toBeNull();
  expect(screen.queryByTitle(/^Toggle fullscreen/)).not.toBeNull();

  rerender(<MDEditor value="" commandsFilter={hide('fullscreen')} />);
  expect(screen.queryByTitle(/^Add bold text/)).not.toBeNull();
  expect(screen.queryByTitle(/^Toggle fullscreen/)).toBeNull();
});

it('MDEditor KeyboardEvent onChange', async () => {
  const handleChange = jest.fn((value, evn, state) => value);
  render(
    <MDEditor
      value=""
      textareaProps={{
        title: 'test',
      }}
      onChange={handleChange}
    />,
  );
  const input = screen.getByTitle('test');
  userEvent.type(input, 'Hello,{enter}World!');
  expect(handleChange).toHaveLength(3);
  // expect(handleChange).lastReturnedWith('!');
  // expect(handleChange).nthCalledWith(7, '\n');
});

it('MDEditor KeyboardEvent onHeightChange', async () => {
  const handleChange = jest.fn((value, propsValue, state) => {
    return propsValue;
  });
  const MyComponent = () => {
    const [height, setHeight] = React.useState(300);
    React.useEffect(() => {
      setHeight(500);
    }, []);
    return (
      <MDEditor
        value=""
        height={height}
        textareaProps={{
          title: 'test',
        }}
        onHeightChange={handleChange}
      />
    );
  };
  render(<MyComponent />);
  expect(handleChange).lastReturnedWith(500);
  expect(handleChange).toHaveLength(3);
});

describe('drag bar', () => {
  const drag = (container: HTMLElement, from: number, to: number) => {
    fireEvent.mouseDown(container.querySelector('.w-md-editor-bar')!, { clientY: from });
    fireEvent.mouseMove(document, { clientY: to });
    fireEvent.mouseUp(document);
  };

  it('uses the current minHeight and maxHeight', () => {
    const { container, rerender } = render(<MDEditor value="" height={200} minHeight={150} maxHeight={300} />);
    rerender(<MDEditor value="" height={200} minHeight={50} maxHeight={600} />);
    drag(container, 200, 500);
    expect(container.firstChild).toHaveStyle({ height: '500px' });
    drag(container, 500, 80);
    expect(container.firstChild).toHaveStyle({ height: '80px' });
  });

  it('can be dragged to the top edge of the window', () => {
    const { container } = render(<MDEditor value="" height={400} />);
    drag(container, 200, 0);
    expect(container.firstChild).toHaveStyle({ height: '200px' });
  });
});

it('calls onClick and still closes an open toolbar menu', () => {
  const handleClick = jest.fn();
  const { container } = render(<MDEditor value="" textareaProps={{ title: 'test' }} onClick={handleClick} />);
  fireEvent.click(screen.getByLabelText('Insert title'));
  expect(container.querySelector('.w-md-editor-toolbar-child.active')).toBeInTheDocument();
  fireEvent.click(screen.getByTitle('test'));
  expect(handleClick).toHaveBeenCalledTimes(1);
  expect(container.querySelector('.w-md-editor-toolbar-child.active')).not.toBeInTheDocument();
});

describe.each(modeEditors)('MDEditor %s mode', (modeName, EditorComponent) => {
  it('exposes Markdown preview component', () => {
    expect(EditorComponent.Markdown).toBeDefined();
  });

  it('renders editor textarea', () => {
    render(<EditorComponent value="**Hello world!!!**" textareaProps={{ title: `${modeName}-textarea` }} />);
    expect(screen.getByTitle(`${modeName}-textarea`)).toBeInTheDocument();
  });

  it('calls onChange when textarea value changes', () => {
    const handleChange = jest.fn();
    render(
      <EditorComponent
        value="**Hello world!!!**"
        textareaProps={{ title: `${modeName}-change-textarea` }}
        onChange={handleChange}
      />,
    );
    const textarea = screen.getByTitle(`${modeName}-change-textarea`);
    fireEvent.change(textarea, { target: { value: '# title' } });
    expect(handleChange.mock.calls.at(-1)?.[0]).toBe('# title');
    fireEvent.change(textarea, { target: { value: '' } });
    expect(handleChange.mock.calls.at(-1)?.[0]).toBe('');
  });

  it('Markdown renders source content', () => {
    const { container } = render(<EditorComponent.Markdown source={'```js\nconsole.log("hello")\n```'} />);
    expect(container).toHaveTextContent('console.log("hello")');
  });
});

describe('body overflow in fullscreen', () => {
  afterEach(() => {
    document.body.style.overflow = '';
  });

  it('is reset when the editor is removed', () => {
    document.body.style.overflow = 'auto';
    const { unmount } = render(<MDEditor value="" />);
    fireEvent.click(screen.getByLabelText('Toggle fullscreen (ctrl + 0)'));
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('auto');
  });

  it('is reset when an editor that started in fullscreen leaves it', () => {
    render(<MDEditor value="" fullscreen />);
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.click(screen.getByLabelText('Toggle fullscreen (ctrl + 0)'));
    expect(document.body.style.overflow).toBe('');
  });
});

it('calls onHeightChange only when the height changes', () => {
  const onHeightChange = jest.fn();
  const MyComponent = () => {
    const [value, setValue] = React.useState('');
    return (
      <MDEditor
        value={value}
        height={200}
        textareaProps={{ title: 'test' }}
        onChange={(value) => setValue(value || '')}
        onHeightChange={(height) => onHeightChange(height)}
      />
    );
  };
  const { container } = render(<MyComponent />);
  fireEvent.mouseDown(container.querySelector('.w-md-editor-bar')!, { clientY: 200 });
  fireEvent.mouseMove(document, { clientY: 300 });
  fireEvent.mouseUp(document);
  fireEvent.change(screen.getByTitle('test'), { target: { value: 'hello' } });
  expect(onHeightChange.mock.calls).toEqual([[300]]);
});

it('keeps textareaProps.style', () => {
  const textareaProps = { title: 'styled', style: { letterSpacing: '2px' } };
  const { rerender } = render(<MDEditor value="" textareaProps={textareaProps} />);
  expect(screen.getByTitle('styled').style.letterSpacing).toBe('2px');

  rerender(<MDEditor value="" textareaProps={textareaProps} highlightEnable={false} />);
  expect(screen.getByTitle('styled').style.letterSpacing).toBe('2px');
  expect(screen.getByTitle('styled').style.overflow).toBe('auto');

  rerender(
    <MDEditor value="" textareaProps={textareaProps} components={{ textarea: (props) => <textarea {...(props as {})} /> }} />,
  );
  expect(screen.getByTitle('styled').style.letterSpacing).toBe('2px');
});
