import {beforeEach, describe, expect, it, vi} from 'vitest';
import {useSnackbarStore} from './snackbar-store';

describe('useSnackbarStore', () => {
  beforeEach(() => {
    useSnackbarStore.setState({message: undefined});
  });

  it('lets the message know it was dismissed', () => {
    const onDismiss = vi.fn();
    useSnackbarStore.getState().showMessage('Se quitó la carpeta.', {onDismiss});

    useSnackbarStore.getState().dismiss();

    expect(onDismiss).toHaveBeenCalledOnce();
    expect(useSnackbarStore.getState().message).toBeUndefined();
  });

  it('dismisses the current message when a new one replaces it', () => {
    const onDismiss = vi.fn();
    useSnackbarStore.getState().showMessage('Se quitó la carpeta.', {onDismiss});

    useSnackbarStore.getState().showMessage('Abriendo Celeste.');

    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('runs the action instead of dismissing the message', () => {
    const onPress = vi.fn();
    const onDismiss = vi.fn();
    useSnackbarStore
      .getState()
      .showMessage('Se quitó la carpeta.', {action: {label: 'Deshacer', onPress}, onDismiss});

    useSnackbarStore.getState().pressAction();

    expect(onPress).toHaveBeenCalledOnce();
    expect(onDismiss).not.toHaveBeenCalled();
  });
});
