import {queryOptions, useQueryClient} from '@tanstack/react-query';
import {useEffect} from 'react';
import {useSnackbarStore} from '../components/snackbar-store';
import {messages} from '../messages';
import {queryKeys} from './query-keys';

const updateMessages = messages.settings.about.update;

export const applicationUpdateQuery = queryOptions({
  queryKey: queryKeys.applicationUpdate,
  queryFn: () => window.estante.getApplicationUpdate(),
});

export function useApplicationUpdateChanges(): void {
  const queryClient = useQueryClient();
  const showMessage = useSnackbarStore(state => state.showMessage);
  useEffect(
    () =>
      window.estante.onApplicationUpdateChanged(update => {
        queryClient.setQueryData(queryKeys.applicationUpdate, update);
        if (update.status === 'ready') {
          showMessage(updateMessages.readyAnnouncement(update.version), {
            action: {
              label: updateMessages.restart,
              onPress: () => {
                void window.estante.installApplicationUpdate();
              },
            },
          });
        }
      }),
    [queryClient, showMessage],
  );
}
