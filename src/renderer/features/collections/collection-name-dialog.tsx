import {useMutation} from '@tanstack/react-query';
import {useState} from 'react';
import {COLLECTION_NAME_MAXIMUM_LENGTH} from '../../../shared/model/game-collection';
import type {Result} from '../../../shared/result';
import {DialogForm} from '../../components/dialog-form';
import {ModalDialog} from '../../components/modal-dialog';
import {TextField} from '../../components/text-field';
import {messages} from '../../messages';

interface CollectionNameFormProperties {
  title: string;
  submitLabel: string;
  initialName: string;
  saveName: (name: string) => Promise<Result<undefined, keyof typeof messages.collections.errors>>;
  onClose: () => void;
}

function CollectionNameForm({
  title,
  submitLabel,
  initialName,
  saveName,
  onClose,
}: CollectionNameFormProperties) {
  const [name, setName] = useState(initialName);
  const save = useMutation({
    mutationFn: saveName,
    onSuccess: result => {
      if (result.ok) {
        onClose();
      }
    },
  });

  return (
    <DialogForm
      title={title}
      cancelLabel={messages.collections.cancel}
      submitLabel={submitLabel}
      isSubmitDisabled={name.trim() === '' || save.isPending}
      onCancel={onClose}
      onSubmit={() => {
        save.mutate(name.trim());
      }}
    >
      <TextField
        label={messages.collections.name}
        errorMessage={
          save.data?.ok === false ? messages.collections.errors[save.data.error.code] : undefined
        }
        maxLength={COLLECTION_NAME_MAXIMUM_LENGTH}
        autoFocus
        value={name}
        onChange={newName => {
          setName(newName);
          save.reset();
        }}
      />
    </DialogForm>
  );
}

interface CollectionNameDialogProperties extends CollectionNameFormProperties {
  isOpen: boolean;
}

export function CollectionNameDialog({
  isOpen,
  onClose,
  ...collectionName
}: CollectionNameDialogProperties) {
  return (
    <ModalDialog isOpen={isOpen} onClose={onClose}>
      <CollectionNameForm {...collectionName} onClose={onClose} />
    </ModalDialog>
  );
}
