import {useMutation} from '@tanstack/react-query';
import type {GameSummary, MetadataProviderId} from '../../../shared/model/game';
import {useSnackbarStore} from '../../components/snackbar-store';
import {messages} from '../../messages';

interface ProviderGameChoice {
  game: GameSummary;
  provider: MetadataProviderId;
  providerGameId: string;
}

export function useChooseProviderGame() {
  const showMessage = useSnackbarStore(state => state.showMessage);

  return useMutation({
    mutationFn: ({game, provider, providerGameId}: ProviderGameChoice) =>
      window.estante.chooseProviderGame({gameId: game.id, provider, providerGameId}),
    onSuccess: (result, {provider}) => {
      showMessage(
        result.ok
          ? messages.searchAgain.updated(provider)
          : messages.searchAgain.errors[result.error.code](provider),
      );
    },
  });
}
