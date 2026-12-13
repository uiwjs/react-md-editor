/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import MDEditor from '../core/src';

const pressTab = (textarea: HTMLElement) => fireEvent.keyDown(textarea, { key: 'Tab', code: 'Tab' });

function Editor({ tabSize }: { tabSize: number }) {
  const [value, setValue] = React.useState('text');
  return <MDEditor preview="edit" value={value} onChange={setValue} tabSize={tabSize} />;
}

it('uses the updated tab size without remounting the textarea', () => {
  const { rerender } = render(<Editor tabSize={1} />);
  const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
  textarea.focus();

  rerender(<Editor tabSize={2} />);
  expect(textarea).toHaveFocus();
  expect(pressTab(textarea)).toBe(false);
  const updatedValue = textarea.value;

  rerender(<Editor key="fresh" tabSize={2} />);
  const fresh = screen.getByRole('textbox') as HTMLTextAreaElement;
  fresh.focus();
  pressTab(fresh);
  expect(fresh.value).not.toBe('text');
  expect(updatedValue).toBe(fresh.value);
});

it('lets the browser handle Tab when defaultTabEnable is turned on', () => {
  const { rerender } = render(<MDEditor preview="edit" />);
  const textarea = screen.getByRole('textbox');

  rerender(<MDEditor preview="edit" defaultTabEnable />);
  expect(pressTab(textarea)).toBe(true);
  expect(textarea).toHaveValue('');

  rerender(<MDEditor preview="edit" defaultTabEnable={false} />);
  expect(pressTab(textarea)).toBe(false);
});
