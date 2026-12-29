import {act, render, screen} from '@testing-library/react';
import {beforeEach, expect, it, vi} from 'vitest';
import type {EstanteApi} from '../../shared/contract/estante-api';
import {OnScreenKeyboard} from './on-screen-keyboard';
import {useOnScreenKeyboardStore} from './on-screen-keyboard-store';

const insertText = vi.fn<EstanteApi['insertText']>(() => Promise.resolve(undefined));
const pressEditingKey = vi.fn<EstanteApi['pressEditingKey']>(() => Promise.resolve(undefined));

function press(name: string): void {
  act(() => {
    screen.getByRole('button', {name}).click();
  });
}

function insertedTexts(): string[] {
  return insertText.mock.calls.map(([{text}]) => text);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('estante', {insertText, pressEditingKey});
  render(
    <>
      <input aria-label="Nombre" />
      <button type="button">Guardar</button>
      <OnScreenKeyboard />
    </>,
  );
  const field = screen.getByRole<HTMLInputElement>('textbox', {name: 'Nombre'});
  act(() => {
    field.focus();
    useOnScreenKeyboardStore.getState().openFor(field);
  });
});

it('writes one capital letter, or all of them once locked', () => {
  press('Mayúsculas');
  press('Ñ');
  press('a');
  press('Mayúsculas');
  press('Mayúsculas: siguiente letra');
  press('É');
  press('B');
  press('Mayúsculas: fijas');
  press('c');

  expect(insertedTexts()).toEqual(['Ñ', 'a', 'É', 'B', 'c']);
});

it('edits what is written with the buttons of the controller', () => {
  const {runCommand} = useOnScreenKeyboardStore.getState();
  act(() => {
    runCommand('accept');
    runCommand('insertSpace');
    runCommand('erase');
    runCommand('moveCaretBack');
    runCommand('moveCaretForward');
  });

  expect(insertedTexts()).toEqual(['g', ' ']);
  expect(pressEditingKey.mock.calls.map(([{key}]) => key)).toEqual([
    'Backspace',
    'ArrowLeft',
    'ArrowRight',
  ]);
});

it.each(['back', 'finish'] as const)('closes with %s and leaves the field focused', command => {
  act(() => {
    useOnScreenKeyboardStore.getState().runCommand(command);
  });

  expect(screen.queryByRole('group')).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole('textbox'));
});

it('closes when the focus leaves the field', () => {
  act(() => {
    screen.getByRole('button', {name: 'Guardar'}).focus();
  });

  expect(screen.queryByRole('group')).toBeNull();
});
