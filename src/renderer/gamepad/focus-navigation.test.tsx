import {render, screen} from '@testing-library/react';
import {
  Button,
  Link,
  Menu,
  MenuItem,
  MenuTrigger,
  Popover,
  ToggleButton,
} from 'react-aria-components';
import {expect, it, vi} from 'vitest';
import {closeTopLayer, pressFocusedElement} from './focus-navigation';

it('presses buttons and links once', () => {
  const onPress = vi.fn();
  const onClick = vi.fn((event: React.MouseEvent) => {
    event.preventDefault();
  });
  const onChange = vi.fn();
  render(
    <>
      <Button onPress={onPress}>Jugar</Button>
      <Link href="/library" onClick={onClick}>
        Biblioteca
      </Link>
      <ToggleButton onChange={onChange}>Favorito</ToggleButton>
    </>,
  );

  screen.getByRole('button', {name: 'Jugar'}).focus();
  pressFocusedElement();
  expect(onPress).toHaveBeenCalledOnce();

  screen.getByRole('link', {name: 'Biblioteca'}).focus();
  pressFocusedElement();
  expect(onClick).toHaveBeenCalledOnce();

  screen.getByRole('button', {name: 'Favorito'}).focus();
  pressFocusedElement();
  expect(onChange).toHaveBeenCalledExactlyOnceWith(true);
});

it('opens a menu on its first item', async () => {
  const onAction = vi.fn();
  render(
    <MenuTrigger>
      <Button>Más acciones</Button>
      <Popover>
        <Menu onAction={onAction}>
          <MenuItem id="searchAgain">Buscar de nuevo</MenuItem>
          <MenuItem id="remove">Quitar</MenuItem>
        </Menu>
      </Popover>
    </MenuTrigger>,
  );

  screen.getByRole('button', {name: 'Más acciones'}).focus();
  pressFocusedElement();
  const firstItem = await screen.findByRole('menuitem', {name: 'Buscar de nuevo'});
  await vi.waitFor(() => {
    expect(document.activeElement).toBe(firstItem);
  });
  pressFocusedElement();

  expect(onAction).toHaveBeenCalledOnce();
  expect(onAction.mock.calls[0]?.[0]).toBe('searchAgain');
});

it('closes only the top layer while a tooltip fades away', async () => {
  const pressedKeys: string[] = [];
  render(
    <>
      <button
        type="button"
        onKeyDown={event => {
          pressedKeys.push(event.key);
        }}
      >
        Cerrar
      </button>
      <div role="tooltip" data-exiting="true">
        Cerrar detalles
      </div>
    </>,
  );
  screen.getByRole('button', {name: 'Cerrar'}).focus();

  closeTopLayer();
  await new Promise(requestAnimationFrame);

  expect(pressedKeys).toEqual(['Escape']);
});
