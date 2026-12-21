import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {useState} from 'react';
import {FieldError, Form, Input, Label, Text, TextField} from 'react-aria-components';
import type {MetadataProviderId} from '../../../shared/model/game';
import {queryKeys} from '../../api/query-keys';
import {Button} from '../../components/button';
import {Icon} from '../../components/icon';
import {useSnackbarStore} from '../../components/snackbar-store';
import {messages} from '../../messages';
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

  return (
    <section className={styles.card} aria-labelledby="metadata-provider-heading">
      <h2 id="metadata-provider-heading" className={styles.cardHeading}>
        {providerMessages.heading}
      </h2>
      <div className={styles.row}>
        <Icon name="key" className={styles.rowIcon} />
        <div className={styles.rowText}>
          <span className={styles.rowTitle}>{providerMessages.apiKeyTitle}</span>
          {settings.data && (
            <span className={styles.rowSupportingText}>
              {providerMessages.apiKeySources[settings.data.apiKeySource]}
            </span>
          )}
        </div>
        {settings.data?.apiKeySource === 'user' && (
          <Button
            variant="text"
            isDisabled={removeApiKey.isPending}
            onPress={() => {
              removeApiKey.mutate();
            }}
          >
            {providerMessages.removeApiKey}
          </Button>
        )}
      </div>
      <Form
        className={styles.apiKeyForm}
        validationBehavior="aria"
        onSubmit={event => {
          event.preventDefault();
          saveApiKey.mutate(apiKey.trim());
        }}
      >
        <TextField
          className={styles.textField}
          type="password"
          autoComplete="off"
          value={apiKey}
          onChange={newApiKey => {
            setApiKey(newApiKey);
            setErrorMessage(undefined);
          }}
          isInvalid={errorMessage !== undefined}
        >
          <Label className={styles.textFieldLabel}>{providerMessages.apiKeyLabel}</Label>
          <Input className={styles.textFieldInput} spellCheck={false} />
          <Text slot="description" className={styles.textFieldSupportingText}>
            {providerMessages.apiKeyDescription}
          </Text>
          <FieldError className={styles.textFieldError}>{errorMessage}</FieldError>
        </TextField>
        <div className={styles.cardFooter}>
          <Button
            variant="filled"
            type="submit"
            isDisabled={apiKey.trim() === '' || saveApiKey.isPending}
          >
            {providerMessages.saveApiKey}
          </Button>
          <Button
            variant="text"
            iconName="open_in_new"
            onPress={() => {
              void window.estante.openMetadataProviderApiKeyPage({provider: METADATA_PROVIDER});
            }}
          >
            {providerMessages.getApiKey}
          </Button>
        </div>
      </Form>
    </section>
  );
}
