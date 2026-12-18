import {useMutation} from '@tanstack/react-query';
import type {GameSummary} from '../../../shared/model/game';
import {useSnackbarStore} from '../../components/snackbar-store';
import {messages} from '../../messages';

export function useRemoveGame() {
  const showMessage = useSnackbarStore(state => state.showMessage);

  return useMutation({
    mutationFn: (game: GameSummary) => window.estante.removeGame({gameId: game.id}),
    onSuccess: (result, game) => {
      if (result.ok) {
        showMessage(messages.gameDetails.gameRemoved(game.name), {
          action: {
            label: messages.gameDetails.undo,
            onPress: () => {
              void window.estante.restoreGame({gameId: game.id});
            },
          },
        });
      }
    },
  });
}
