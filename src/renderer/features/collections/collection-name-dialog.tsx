import {useMutation} from '@tanstack/react-query';
import {useState} from 'react';
import {COLLECTION_NAME_MAXIMUM_LENGTH} from '../../../shared/model/game-collection';
import type {Result} from '../../../shared/result';
import {FormDialog} from '../../components/form-dialog';
import {TextField} from '../../components/text-field';
import {messages} from '../../messages';

interface CollectionNameDialogProperties {
  title: string;
  submitLabel: string;
  initialName: string;
  saveName: (name: string) => Promise<Result<undefined, keyof typeof messages.collections.errors>>;
  onClose: () => void;
}

export function CollectionNameDialog({
  title,
  submitLabel,
  initialName,
  saveName,
  onClose,
}: CollectionNameDialogProperties) {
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
    <FormDialog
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
    </FormDialog>
  );
}
