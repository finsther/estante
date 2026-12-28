import {useMutation} from '@tanstack/react-query';
import {useState} from 'react';
import {MenuTrigger} from 'react-aria-components';
import type {GameCollection} from '../../../shared/model/game-collection';
import {ActionMenu} from '../../components/action-menu';
import {ConfirmationDialog} from '../../components/confirmation-dialog';
import {IconButton} from '../../components/icon-button';
import {messages} from '../../messages';
import {CollectionNameDialog} from '../collections/collection-name-dialog';
import {FilterChipMenu} from './filter-chip-menu';

const collectionActions = [
  {key: 'rename', label: messages.collections.rename, iconName: 'edit'},
  {key: 'remove', label: messages.collections.remove, iconName: 'delete'},
] as const;

type CollectionAction = (typeof collectionActions)[number]['key'];

function CollectionActions({collection}: {collection: GameCollection}) {
  const [chosenAction, setChosenAction] = useState<CollectionAction>();
  const removeCollection = useMutation({
    mutationFn: () => window.estante.removeGameCollection({collectionId: collection.id}),
  });

  function close(): void {
    setChosenAction(undefined);
  }

  return (
    <>
      <MenuTrigger>
        <IconButton
          variant="standard"
          iconName="more_vert"
          aria-label={messages.collections.actionsOf(collection.name)}
        />
        <ActionMenu
          label={messages.collections.actionsOf(collection.name)}
          items={collectionActions}
          placement="bottom start"
          onAction={setChosenAction}
        />
      </MenuTrigger>
      {chosenAction === 'rename' && (
        <CollectionNameDialog
          title={messages.collections.rename}
          submitLabel={messages.collections.confirmRename}
          initialName={collection.name}
          saveName={name =>
            window.estante.renameGameCollection({collectionId: collection.id, name})
          }
          onClose={close}
        />
      )}
      <ConfirmationDialog
        title={messages.collections.removeQuestion(collection.name)}
        cancelLabel={messages.collections.cancel}
        confirmLabel={messages.collections.confirmRemove}
        isOpen={chosenAction === 'remove'}
        isConfirming={removeCollection.isPending}
        onCancel={close}
        onConfirm={() => {
          removeCollection.mutate(undefined, {onSettled: close});
        }}
      >
        <p>{messages.collections.removeExplanation}</p>
      </ConfirmationDialog>
    </>
  );
}

interface CollectionFilterProperties {
  collections: readonly GameCollection[];
  selectedCollection: GameCollection | undefined;
  onSelectionChange: (collectionId: number | undefined) => void;
}

export function CollectionFilter({
  collections,
  selectedCollection,
  onSelectionChange,
}: CollectionFilterProperties) {
  return (
    <>
      <FilterChipMenu
        filterName={messages.library.collectionFilter}
        noFilterLabel={messages.library.allCollections}
        options={collections.map(({id, name}) => ({key: String(id), label: name}))}
        selectedKey={selectedCollection && String(selectedCollection.id)}
        onSelectionChange={collectionId => {
          onSelectionChange(collectionId === undefined ? undefined : Number(collectionId));
        }}
      />
      {selectedCollection !== undefined && (
        <CollectionActions key={selectedCollection.id} collection={selectedCollection} />
      )}
    </>
  );
}
