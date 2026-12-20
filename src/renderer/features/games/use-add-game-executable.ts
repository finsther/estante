import {useMutation, useQueryClient} from '@tanstack/react-query';
import {useNavigate} from '@tanstack/react-router';
import {queryKeys} from '../../api/query-keys';
import {useSnackbarStore} from '../../components/snackbar-store';
import {messages} from '../../messages';
import {useFeaturedGameStore} from './featured-game-store';

export function useAddGameExecutable() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const featureGame = useFeaturedGameStore(state => state.featureGame);
  const showMessage = useSnackbarStore(state => state.showMessage);

  return useMutation({
    mutationFn: () => window.estante.addGameExecutable(),
    onSuccess: async result => {
      if (result.ok) {
        // Inicio must already list the new game, or Jugar would focus the previous one.
        await queryClient.invalidateQueries({queryKey: queryKeys.games});
        featureGame(result.value.gameId);
        await navigate({to: '/', state: {shouldFocusPlayButton: true}});
      } else if (result.error.code === 'gameAlreadyInLibrary') {
        showMessage(messages.games.gameAlreadyInLibrary);
      }
    },
  });
}
