import {useMutation} from '@tanstack/react-query';
import type {GameSummary} from '../../../shared/model/game';
import {useSnackbarStore} from '../../components/snackbar-store';
import {messages} from '../../messages';

export function useLaunchGame() {
  const showMessage = useSnackbarStore(state => state.showMessage);

  return useMutation({
    mutationFn: (game: GameSummary) => window.estante.launchGame({gameId: game.id}),
    onSuccess: (result, game) => {
      showMessage(
        result.ok
          ? messages.games.launching(game.name, game.store)
          : messages.games.launchErrors[result.error.code](game.name, game.store),
      );
    },
  });
}
