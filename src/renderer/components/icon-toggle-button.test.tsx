import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect, it, vi} from 'vitest';
import {IconToggleButton} from './icon-toggle-button';

it('animates a change once it is shown, and only when it was made here', async () => {
  const onChange = vi.fn();
  const favorite = (isSelected: boolean) => (
    <IconToggleButton
      variant="standard"
      iconName="favorite"
      aria-label="Favorito"
      isSelected={isSelected}
      onChange={onChange}
    />
  );
  const {rerender} = render(favorite(true));
  const button = screen.getByRole('button', {name: 'Favorito'});
  rerender(favorite(false));
  expect(button.hasAttribute('data-just-changed')).toBe(false);

  await userEvent.click(button);
  expect(onChange).toHaveBeenCalledExactlyOnceWith(true);
  expect(button.hasAttribute('data-just-changed')).toBe(false);
  rerender(favorite(true));
  expect(button.hasAttribute('data-just-changed')).toBe(true);
});
