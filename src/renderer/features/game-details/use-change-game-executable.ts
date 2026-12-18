import {useMutation} from '@tanstack/react-query';
import type {GameSummary} from '../../../shared/model/game';
import {useSnackbarStore} from '../../components/snackbar-store';
import {messages} from '../../messages';

export function useChangeGameExecutable() {
  const showMessage = useSnackbarStore(state => state.showMessage);

  return useMutation({
    mutationFn: (game: GameSummary) => window.estante.changeGameExecutable({gameId: game.id}),
    onSuccess: (result, game) => {
      if (result.ok) {
        showMessage(messages.gameDetails.executableChanged(game.name));
      }
    },
  });
}
