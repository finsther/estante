import {useMutation, useMutationState} from '@tanstack/react-query';
import {requestChannelNames} from '../../../shared/contract/channel-names';
import {requestChannels} from '../../../shared/contract/request-channels';

const addLibraryFolderMutationKey = [requestChannelNames.addLibraryFolder];

export function useAddLibraryFolder() {
  return useMutation({
    mutationKey: addLibraryFolderMutationKey,
    mutationFn: () => window.estante.addLibraryFolder(),
  });
}

export function useIsLastAddedFolderAlreadyInLibrary(): boolean {
  const results = useMutationState({
    filters: {mutationKey: addLibraryFolderMutationKey, status: 'success'},
    // The mutation cache holds every mutation, so it cannot keep this one's response type.
    select: mutation =>
      requestChannels.addLibraryFolder.response.safeParse(mutation.state.data).data,
  });
  const lastResult = results.at(-1);
  return lastResult?.ok === false && lastResult.error.code === 'folderAlreadyAdded';
}
