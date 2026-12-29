import {useLayoutEffect, useRef, useState, type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {Icon} from '../components/icon';
import {KeyboardKey} from '../components/keyboard-key';
import {prefersReducedMotion} from '../components/prefers-reduced-motion';
import {useLastDefined} from '../components/use-last-defined';
import {messages} from '../messages';
import {keyRows, type Key, type KeyAction} from './key-layout';
import styles from './on-screen-keyboard.module.css';
import {
  characterShown,
  isMultiline,
  useOnScreenKeyboardStore,
  type TextField,
} from './on-screen-keyboard-store';

const keyboardMessages = messages.onScreenKeyboard;

const actionIcons: Partial<Record<KeyAction, string>> = {
  moveCaretBack: 'chevron_left',
  moveCaretForward: 'chevron_right',
  insertSpace: 'space_bar',
  insertLineBreak: 'keyboard_return',
  erase: 'backspace',
  finish: 'check',
};

const gamepadButtons: Partial<Record<KeyAction, string>> = {
  moveCaretBack: 'LB',
  moveCaretForward: 'RB',
  insertSpace: 'Y',
  erase: 'X',
  finish: '☰',
};

function useKeyContent(key: Key): {label: string; content: ReactNode} {
  const page = useOnScreenKeyboardStore(state => state.page);
  const capitals = useOnScreenKeyboardStore(state => state.capitals);
  if ('character' in key) {
    const character = characterShown(key.character, capitals);
    return {label: character, content: character};
  }
  if (key.action === 'changePage') {
    return {
      label: keyboardMessages.showPage[page === 'letters' ? 'symbols' : 'letters'],
      content: page === 'letters' ? '#+=' : 'ABC',
    };
  }
  if (key.action === 'changeCapitals') {
    return {
      label: keyboardMessages.capitals[capitals],
      content: (
        <Icon name={capitals === 'locked' ? 'shift_lock' : 'shift'} isFilled={capitals !== 'off'} />
      ),
    };
  }
  const gamepadButton = gamepadButtons[key.action];
  return {
    label: keyboardMessages.actions[key.action],
    content: (
      <>
        <Icon name={actionIcons[key.action] ?? ''} />
        {gamepadButton !== undefined && (
          <KeyboardKey className={styles.gamepadButton}>{gamepadButton}</KeyboardKey>
        )}
      </>
    ),
  };
}

interface KeyButtonProperties {
  keyboardKey: Key;
  row: number;
  index: number;
}

function KeyButton({keyboardKey, row, index}: KeyButtonProperties) {
  const {label, content} = useKeyContent(keyboardKey);
  const press = useOnScreenKeyboardStore(state => state.press);
  const highlight = useOnScreenKeyboardStore(state => state.highlight);
  const isHighlighted = useOnScreenKeyboardStore(
    ({highlightedKey}) => highlightedKey.row === row && highlightedKey.index === index,
  );

  return (
    <button
      type="button"
      tabIndex={-1}
      className={styles.key}
      style={{gridColumnEnd: `span ${String(keyboardKey.columnCount)}`}}
      aria-label={label}
      data-action={'action' in keyboardKey ? keyboardKey.action : undefined}
      data-highlighted={isHighlighted || undefined}
      // Pressing a key with the mouse must leave the focus in the field.
      onMouseDown={event => {
        event.preventDefault();
      }}
      onClick={() => {
        highlight({row, index});
        press(keyboardKey);
      }}
    >
      {content}
    </button>
  );
}

function isTypedByHand({isTrusted, key}: KeyboardEvent): boolean {
  return isTrusted && key.length === 1;
}

function useClosingWithoutField(field: TextField | undefined): void {
  const close = useOnScreenKeyboardStore(state => state.close);

  useLayoutEffect(() => {
    if (field === undefined) {
      return;
    }
    function closeOnceUnfocused(): void {
      // The field is still the active element when only the window lost the focus.
      if (document.activeElement !== field) {
        close();
      }
    }
    function closeForRealKeyboard(event: KeyboardEvent): void {
      if (isTypedByHand(event)) {
        close();
      }
    }
    document.addEventListener('focusin', closeOnceUnfocused);
    document.addEventListener('focusout', closeOnceUnfocused);
    document.addEventListener('keydown', closeForRealKeyboard, {capture: true});
    return () => {
      document.removeEventListener('focusin', closeOnceUnfocused);
      document.removeEventListener('focusout', closeOnceUnfocused);
      document.removeEventListener('keydown', closeForRealKeyboard, {capture: true});
    };
  }, [field, close]);
}

function KeyboardPanel({field}: {field: TextField}) {
  const isOpen = useOnScreenKeyboardStore(state => state.field !== undefined);
  const page = useOnScreenKeyboardStore(state => state.page);
  const panelReference = useRef<HTMLDivElement>(null);

  // The screens leave this space free, so the field is never under the keyboard.
  useLayoutEffect(() => {
    if (!isOpen || panelReference.current === null) {
      return;
    }
    const {style} = document.documentElement;
    style.setProperty(
      '--on-screen-keyboard-height',
      `${String(panelReference.current.offsetHeight)}px`,
    );
    field.scrollIntoView({block: 'nearest'});
    return () => {
      style.removeProperty('--on-screen-keyboard-height');
    };
  }, [field, isOpen]);

  return (
    <div
      ref={panelReference}
      role="group"
      aria-label={keyboardMessages.title}
      className={styles.panel}
      data-leaving={!isOpen || undefined}
      inert={!isOpen}
    >
      <div className={styles.keys}>
        {keyRows(page, isMultiline(field)).map((keys, row) =>
          keys.map((key, index) => (
            <KeyButton
              key={`${String(row)}-${String(index)}`}
              keyboardKey={key}
              row={row}
              index={index}
            />
          )),
        )}
      </div>
    </div>
  );
}

export function OnScreenKeyboard() {
  const field = useOnScreenKeyboardStore(state => state.field);
  const shownField = useLastDefined(field);
  const [goneField, setGoneField] = useState<TextField>();
  useClosingWithoutField(field);

  if (field !== undefined && goneField !== undefined) {
    setGoneField(undefined);
  }
  const isGone = field === undefined && (goneField === shownField || prefersReducedMotion());
  if (shownField === undefined || isGone) {
    return null;
  }
  // Marked as React Aria's own top layer, so open dialogs neither disable it nor close when it is pressed.
  return createPortal(
    <div
      data-react-aria-top-layer="true"
      onAnimationEnd={() => {
        if (field === undefined) {
          setGoneField(shownField);
        }
      }}
    >
      <KeyboardPanel field={shownField} />
    </div>,
    document.body,
  );
}
