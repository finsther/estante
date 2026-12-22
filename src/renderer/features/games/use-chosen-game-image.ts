import {useMutation} from '@tanstack/react-query';
import type {ChosenImageKind, GameSummary} from '../../../shared/model/game';
import {useSnackbarStore} from '../../components/snackbar-store';
import {messages} from '../../messages';

interface ChosenImageChange {
  readonly game: GameSummary;
  readonly kind: ChosenImageKind;
}

export function useChooseGameImage() {
  const showMessage = useSnackbarStore(state => state.showMessage);

  return useMutation({
    mutationFn: ({game, kind}: ChosenImageChange) =>
      window.estante.chooseGameImage({gameId: game.id, kind}),
    onSuccess: (result, {game, kind}) => {
      if (result.ok) {
        showMessage(messages.gameImages[kind].saved(game.name));
      } else if (result.error.code === 'unreadableImage') {
        showMessage(messages.gameImages.unreadableImage);
      }
    },
  });
}

export function useRemoveChosenGameImage() {
  const showMessage = useSnackbarStore(state => state.showMessage);

  return useMutation({
    mutationFn: ({game, kind}: ChosenImageChange) =>
      window.estante.removeChosenGameImage({gameId: game.id, kind}),
    onSuccess: (result, {game, kind}) => {
      if (result.ok) {
        showMessage(messages.gameImages[kind].removed(game.name));
      }
    },
  });
}
