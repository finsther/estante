import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {useState} from 'react';
import type {MetadataProviderId} from '../../../shared/model/game';
import {queryKeys} from '../../api/query-keys';
import {useSnackbarStore} from '../../components/snackbar-store';
import {TextField} from '../../components/text-field';
import {messages} from '../../messages';
import {ProviderAccessCard} from './provider-access-card';
import styles from './settings-screen.module.css';

const METADATA_PROVIDER: MetadataProviderId = 'rawg';
const providerMessages = messages.settings.metadataProvider;

export function MetadataProviderCard() {
  const queryClient = useQueryClient();
  const showMessage = useSnackbarStore(state => state.showMessage);
  const [apiKey, setApiKey] = useState('');
  const [errorMessage, setErrorMessage] = useState<string>();
  const settingsQueryKey = queryKeys.metadataProviderSettings(METADATA_PROVIDER);
  const settings = useQuery({
    queryKey: settingsQueryKey,
    queryFn: () => window.estante.getMetadataProviderSettings({provider: METADATA_PROVIDER}),
  });
  const saveApiKey = useMutation({
    mutationFn: (newApiKey: string) =>
      window.estante.saveMetadataProviderApiKey({provider: METADATA_PROVIDER, apiKey: newApiKey}),
    onSuccess: result => {
      if (result.ok) {
        setApiKey('');
        setErrorMessage(undefined);
        showMessage(providerMessages.apiKeySaved);
        void queryClient.invalidateQueries({queryKey: settingsQueryKey});
      } else {
        setErrorMessage(providerMessages.errors[result.error.code]);
      }
    },
  });
  const removeApiKey = useMutation({
    mutationFn: () => window.estante.removeMetadataProviderApiKey({provider: METADATA_PROVIDER}),
    onSuccess: () => {
      showMessage(providerMessages.apiKeyRemoved);
      void queryClient.invalidateQueries({queryKey: settingsQueryKey});
    },
  });

  function stateMessage(): string | undefined {
    if (settings.data === undefined) {
      return undefined;
    }
    return settings.data.hasApiKey ? providerMessages.usingApiKey : providerMessages.withoutApiKey;
  }

  return (
    <ProviderAccessCard
      headingId="metadata-provider-heading"
      heading={providerMessages.heading}
      title={providerMessages.apiKeyTitle}
      state={stateMessage()}
      removeLabel={providerMessages.removeApiKey}
      isRemoveShown={settings.data?.hasApiKey === true}
      isRemoving={removeApiKey.isPending}
      onRemove={() => {
        removeApiKey.mutate();
      }}
      saveLabel={providerMessages.saveApiKey}
      isSaveDisabled={apiKey.trim() === '' || saveApiKey.isPending}
      onSave={() => {
        saveApiKey.mutate(apiKey.trim());
      }}
      getAccessLabel={providerMessages.getApiKey}
      onGetAccess={() => {
        void window.estante.openMetadataProviderApiKeyPage({provider: METADATA_PROVIDER});
      }}
    >
      <TextField
        className={styles.accessField}
        isMonospaced
        label={providerMessages.apiKeyLabel}
        description={providerMessages.apiKeyDescription}
        errorMessage={errorMessage}
        spellCheck="false"
        type="password"
        autoComplete="off"
        value={apiKey}
        onChange={newApiKey => {
          setApiKey(newApiKey);
          setErrorMessage(undefined);
        }}
      />
    </ProviderAccessCard>
  );
}
