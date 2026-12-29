import {useMutation, useQueryClient} from '@tanstack/react-query';
import {useState} from 'react';
import type {LibraryBackup} from '../../../shared/model/library-backup';
import {Button} from '../../components/button';
import {ConfirmationDialog} from '../../components/confirmation-dialog';
import {useSnackbarStore} from '../../components/snackbar-store';
import {useLastDefined} from '../../components/use-last-defined';
import {messages} from '../../messages';
import styles from './settings-screen.module.css';

const backupMessages = messages.settings.backup;

export function LibraryBackupCard() {
  const queryClient = useQueryClient();
  const showMessage = useSnackbarStore(state => state.showMessage);
  const [chosenBackup, setChosenBackup] = useState<LibraryBackup>();
  const shownBackup = useLastDefined(chosenBackup);
  const saveBackup = useMutation({
    mutationFn: () => window.estante.saveLibraryBackup(),
    onSuccess: result => {
      if (result.ok) {
        showMessage(backupMessages.saved);
      } else if (result.error.code !== 'selectionCancelled') {
        showMessage(backupMessages.errors[result.error.code]);
      }
    },
  });
  const chooseBackup = useMutation({
    mutationFn: () => window.estante.chooseLibraryBackup(),
    onSuccess: result => {
      if (result.ok) {
        setChosenBackup(result.value);
      } else if (result.error.code !== 'selectionCancelled') {
        showMessage(backupMessages.errors[result.error.code]);
      }
    },
  });
  const restoreBackup = useMutation({
    mutationFn: () => window.estante.restoreLibraryBackup(),
    onSuccess: async result => {
      if (result.ok) {
        await queryClient.invalidateQueries();
      }
      setChosenBackup(undefined);
      showMessage(result.ok ? backupMessages.restored : backupMessages.errors[result.error.code]);
    },
  });
  const isBusy = saveBackup.isPending || chooseBackup.isPending || restoreBackup.isPending;

  return (
    <section className={styles.card} aria-labelledby="library-backup-heading">
      <h2 id="library-backup-heading" className={styles.cardHeading}>
        {backupMessages.heading}
      </h2>
      <p className={styles.cardMessage}>{backupMessages.description}</p>
      <div className={styles.cardFooter}>
        <Button
          variant="tonal"
          iconName="save"
          isDisabled={isBusy}
          onPress={() => {
            saveBackup.mutate();
          }}
        >
          {backupMessages.save}
        </Button>
        <Button
          variant="outlined"
          iconName="settings_backup_restore"
          isDisabled={isBusy}
          onPress={() => {
            chooseBackup.mutate();
          }}
        >
          {backupMessages.restore}
        </Button>
      </div>
      <ConfirmationDialog
        title={backupMessages.confirmation.title}
        cancelLabel={backupMessages.confirmation.cancel}
        confirmLabel={backupMessages.confirmation.restore}
        isOpen={chosenBackup !== undefined}
        isConfirming={restoreBackup.isPending}
        onCancel={() => {
          setChosenBackup(undefined);
        }}
        onConfirm={() => {
          restoreBackup.mutate();
        }}
      >
        {shownBackup && (
          <p>{backupMessages.confirmation.contents(shownBackup.savedAt, shownBackup.gameCount)}</p>
        )}
        <p>{backupMessages.confirmation.warning}</p>
      </ConfirmationDialog>
    </section>
  );
}
