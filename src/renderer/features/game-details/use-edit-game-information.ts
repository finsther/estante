import {useMutation} from '@tanstack/react-query';
import type {GameInformation} from '../../../shared/model/game-information';
import {useSnackbarStore} from '../../components/snackbar-store';
import {messages} from '../../messages';

interface GameInformationEdit {
  gameId: number;
  information: GameInformation;
  launchArguments?: string;
}

export function useEditGameInformation() {
  const showMessage = useSnackbarStore(state => state.showMessage);

  return useMutation({
    mutationFn: (edit: GameInformationEdit) => window.estante.editGameInformation(edit),
    onSuccess: result => {
      showMessage(
        result.ok ? messages.gameEditor.saved : messages.gameEditor.errors[result.error.code],
      );
    },
  });
}
