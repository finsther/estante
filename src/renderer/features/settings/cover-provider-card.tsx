import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {useState} from 'react';
import type {CoverProviderCredentials} from '../../../shared/model/cover-provider';
import {queryKeys} from '../../api/query-keys';
import {useSnackbarStore} from '../../components/snackbar-store';
import {TextField} from '../../components/text-field';
import {messages} from '../../messages';
import {ProviderAccessCard} from './provider-access-card';
import styles from './settings-screen.module.css';

const providerMessages = messages.settings.coverProvider;
const noCredentials: CoverProviderCredentials = {clientId: '', clientSecret: ''};

export function CoverProviderCard() {
  const queryClient = useQueryClient();
  const showMessage = useSnackbarStore(state => state.showMessage);
  const [credentials, setCredentials] = useState(noCredentials);
  const [errorMessage, setErrorMessage] = useState<string>();
  const settings = useQuery({
    queryKey: queryKeys.coverProviderSettings,
    queryFn: () => window.estante.getCoverProviderSettings(),
  });
  const saveCredentials = useMutation({
    mutationFn: (newCredentials: CoverProviderCredentials) =>
      window.estante.saveCoverProviderCredentials(newCredentials),
    onSuccess: result => {
      if (result.ok) {
        setCredentials(noCredentials);
        setErrorMessage(undefined);
        showMessage(providerMessages.saved);
        void queryClient.invalidateQueries({queryKey: queryKeys.coverProviderSettings});
      } else {
        setErrorMessage(providerMessages.errors[result.error.code]);
      }
    },
  });
  const removeCredentials = useMutation({
    mutationFn: () => window.estante.removeCoverProviderCredentials(),
    onSuccess: () => {
      showMessage(providerMessages.removed);
      void queryClient.invalidateQueries({queryKey: queryKeys.coverProviderSettings});
    },
  });
  const writtenCredentials: CoverProviderCredentials = {
    clientId: credentials.clientId.trim(),
    clientSecret: credentials.clientSecret.trim(),
  };

  function changeCredentials(change: Partial<CoverProviderCredentials>): void {
    setCredentials({...credentials, ...change});
    setErrorMessage(undefined);
  }

  function stateMessage(): string | undefined {
    if (settings.data === undefined) {
      return undefined;
    }
    return settings.data.hasCredentials
      ? providerMessages.usingCredentials
      : providerMessages.withoutCredentials;
  }

  return (
    <ProviderAccessCard
      headingId="cover-provider-heading"
      heading={providerMessages.heading}
      title={providerMessages.credentialsTitle}
      state={stateMessage()}
      removeLabel={providerMessages.remove}
      isRemoveShown={settings.data?.hasCredentials === true}
      isRemoving={removeCredentials.isPending}
      onRemove={() => {
        removeCredentials.mutate();
      }}
      saveLabel={providerMessages.save}
      isSaveDisabled={
        writtenCredentials.clientId === '' ||
        writtenCredentials.clientSecret === '' ||
        saveCredentials.isPending
      }
      onSave={() => {
        saveCredentials.mutate(writtenCredentials);
      }}
      getAccessLabel={providerMessages.getCredentials}
      onGetAccess={() => {
        void window.estante.openCoverProviderCredentialsPage();
      }}
    >
      <p className={styles.cardMessage}>{providerMessages.instructions}</p>
      <TextField
        className={styles.accessField}
        isMonospaced
        label={providerMessages.clientIdLabel}
        spellCheck="false"
        autoComplete="off"
        value={credentials.clientId}
        onChange={clientId => {
          changeCredentials({clientId});
        }}
      />
      <TextField
        className={styles.accessField}
        isMonospaced
        label={providerMessages.clientSecretLabel}
        description={providerMessages.clientSecretDescription}
        errorMessage={errorMessage}
        spellCheck="false"
        type="password"
        autoComplete="off"
        value={credentials.clientSecret}
        onChange={clientSecret => {
          changeCredentials({clientSecret});
        }}
      />
    </ProviderAccessCard>
  );
}
