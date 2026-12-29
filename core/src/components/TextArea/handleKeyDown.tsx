import { insertTextAtPosition } from '../../utils/InsertTextAtPosition';
import { selectLine } from '../../utils/markdownUtils';
import { TextAreaTextApi } from '../../commands/';

/**
 * - `13` - `Enter`
 * - `9` - `Tab`
 */
function stopPropagation(e: KeyboardEvent | React.KeyboardEvent<HTMLTextAreaElement>) {
  e.stopPropagation();
  e.preventDefault();
}

function handleLineMove(e: KeyboardEvent | React.KeyboardEvent<HTMLTextAreaElement>, direction: number) {
  stopPropagation(e);
  const target = e.target as HTMLTextAreaElement;
  const textArea = new TextAreaTextApi(target);
  let selection = { start: target.selectionStart, end: target.selectionEnd };
  selection = selectLine({ text: target.value, selection });
  if ((direction < 0 && selection.start <= 0) || (direction > 0 && selection.end >= target.value.length)) {
    return;
  }

  const blockText = target.value.slice(selection.start, selection.end);
  if (direction < 0) {
    const prevLineSelection = selectLine({
      text: target.value,
      selection: { start: selection.start - 1, end: selection.start - 1 },
    });
    const prevLineText = target.value.slice(prevLineSelection.start, prevLineSelection.end);
    textArea.setSelectionRange({ start: prevLineSelection.start, end: selection.end });
    insertTextAtPosition(target, `${blockText}\n${prevLineText}`);
    textArea.setSelectionRange({ start: prevLineSelection.start, end: prevLineSelection.start + blockText.length });
  } else {
    const nextLineSelection = selectLine({
      text: target.value,
      selection: { start: selection.end + 1, end: selection.end + 1 },
    });
    const nextLineText = target.value.slice(nextLineSelection.start, nextLineSelection.end);
    textArea.setSelectionRange({ start: selection.start, end: nextLineSelection.end });
    insertTextAtPosition(target, `${nextLineText}\n${blockText}`);
    textArea.setSelectionRange({ start: nextLineSelection.end - blockText.length, end: nextLineSelection.end });
  }
}

export default function handleKeyDown(
  e: KeyboardEvent | React.KeyboardEvent<HTMLTextAreaElement>,
  tabSize: number = 2,
  defaultTabEnable: boolean = false,
) {
  const target = e.target as HTMLTextAreaElement;
  const starVal = target.value.substr(0, target.selectionStart);
  const valArr = starVal.split('\n');
  const currentLineStr = valArr[valArr.length - 1];
  const textArea = new TextAreaTextApi(target);

  /**
   * `9` - `Tab`
   */
  if (!defaultTabEnable && e.code && e.code.toLowerCase() === 'tab') {
    stopPropagation(e);
    const space = new Array(tabSize + 1).join('  ');
    if (target.selectionStart !== target.selectionEnd) {
      const _star = target.value.substring(0, target.selectionStart).split('\n');
      const _end = target.value.substring(0, target.selectionEnd).split('\n');
      const modifiedTextLine: string[] = [];
      // Offset of the first line that changes. `indexOf(modifiedText)` would find
      // an earlier copy of the same text and replace everything after it.
      let modifiedTextStart = 0;
      _end.forEach((item, idx) => {
        if (item !== _star[idx]) {
          modifiedTextLine.push(item);
        } else {
          modifiedTextStart += item.length + 1;
        }
      });
      const modifiedText = modifiedTextLine.join('\n');
      const { selectionStart, selectionEnd } = target;

      textArea.setSelectionRange({
        start: modifiedTextStart,
        end: selectionEnd,
      });

      const lines = modifiedTextLine.map((item) =>
        e.shiftKey ? item.replace(new RegExp(`^${space}`), '') : space + item,
      );
      const text = lines.join('\n');
      if (text !== modifiedText) {
        textArea.replaceSelection(text);
      }

      // A line that is not indented does not change on Shift+Tab, so move the selection by what really changed.
      // The start stays if it is at the end of the line before the first changed one.
      const start = selectionStart + lines[0].length - modifiedTextLine[0].length;
      textArea.setSelectionRange({
        start: selectionStart < modifiedTextStart ? selectionStart : Math.max(start, modifiedTextStart),
        end: selectionEnd + text.length - modifiedText.length,
      });
    } else if (e.shiftKey) {
      const { selectionStart } = target;
      const line = selectLine({ text: target.value, selection: { start: selectionStart, end: selectionStart } });
      if (!space || !target.value.startsWith(space, line.start)) return;
      textArea.setSelectionRange({ start: line.start, end: line.start + space.length });
      textArea.replaceSelection('');
      const position = Math.max(selectionStart - space.length, line.start);
      textArea.setSelectionRange({ start: position, end: position });
    } else {
      return insertTextAtPosition(target, space);
    }
  } else if (
    e.keyCode === 13 &&
    e.code.toLowerCase() === 'enter' &&
    /^[ \t]*(?:[-*]|\d+\.)\s/.test(currentLineStr) &&
    !e.shiftKey
  ) {
    /**
     * `13` - `Enter`
     */
    stopPropagation(e);
    const atEndOfLine = target.selectionEnd === target.value.length || target.value[target.selectionEnd] === '\n';
    const emptyListItem =
      /^[ \t]*(?:[-*]|\d+\.)\s+$/.test(currentLineStr) || /^[ \t]*- \[[ xX]\]\s*$/.test(currentLineStr);
    if (target.selectionStart === target.selectionEnd && atEndOfLine && emptyListItem) {
      textArea.setSelectionRange({
        start: target.selectionStart - currentLineStr.length,
        end: target.selectionEnd,
      });
      return insertTextAtPosition(target, '');
    }
    const listItem = currentLineStr.trimStart();
    const indent = currentLineStr.slice(0, currentLineStr.length - listItem.length);
    let startStr = '- ';

    if (listItem.startsWith('*')) {
      startStr = '* ';
    }

    if (listItem.startsWith('- [ ]') || listItem.startsWith('- [X]') || listItem.startsWith('- [x]')) {
      startStr = '- [ ] ';
    }

    if (/^\d+\.\s/.test(listItem)) {
      startStr = `${parseInt(listItem) + 1}. `;
    }
    return insertTextAtPosition(target, `\n${indent}${startStr}`);
  } else if (e.code && e.code.toLowerCase() === 'keyd' && e.ctrlKey) {
    // Duplicate lines
    stopPropagation(e);
    let selection = { start: target.selectionStart, end: target.selectionEnd };
    const savedSelection = selection;
    selection = selectLine({ text: target.value, selection });
    const textToDuplicate = target.value.slice(selection.start, selection.end);
    textArea.setSelectionRange({ start: selection.end, end: selection.end });
    insertTextAtPosition(target, `\n${textToDuplicate}`);
    textArea.setSelectionRange({ start: savedSelection.start, end: savedSelection.end });
  } else if (e.code && e.code.toLowerCase() === 'arrowup' && e.altKey) {
    handleLineMove(e, -1);
  } else if (e.code && e.code.toLowerCase() === 'arrowdown' && e.altKey) {
    handleLineMove(e, 1);
  }
}
