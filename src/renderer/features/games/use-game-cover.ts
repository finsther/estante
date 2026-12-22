import {useMutation} from '@tanstack/react-query';
import type {GameSummary} from '../../../shared/model/game';
import {useSnackbarStore} from '../../components/snackbar-store';
import {messages} from '../../messages';

const coverMessages = messages.gameCover;

export function useChooseGameCover() {
  const showMessage = useSnackbarStore(state => state.showMessage);

  return useMutation({
    mutationFn: (game: GameSummary) => window.estante.chooseGameCover({gameId: game.id}),
    onSuccess: (result, game) => {
      if (result.ok) {
        showMessage(coverMessages.saved(game.name));
      } else if (result.error.code === 'unreadableImage') {
        showMessage(coverMessages.unreadableImage);
      }
    },
  });
}

export function useRemoveGameCover() {
  const showMessage = useSnackbarStore(state => state.showMessage);

  return useMutation({
    mutationFn: (game: GameSummary) => window.estante.removeGameCover({gameId: game.id}),
    onSuccess: (result, game) => {
      if (result.ok) {
        showMessage(coverMessages.removed(game.name));
      }
    },
  });
}
