import {useMutation, useQuery} from '@tanstack/react-query';
import {useState} from 'react';
import {Button, ToggleButton} from 'react-aria-components';
import {gameCollectionsQuery} from '../../api/library-queries';
import {Icon} from '../../components/icon';
import {messages} from '../../messages';
import {CollectionNameDialog} from '../collections/collection-name-dialog';
import styles from './game-details-dialog.module.css';
import chipStyles from './genre-chips.module.css';

const HEADING_ID = 'game-collections-heading';

interface CollectionMembership {
  readonly collectionId: number;
  readonly isInCollection: boolean;
}

export function GameCollectionsSection({gameId}: {gameId: number}) {
  const collections = useQuery(gameCollectionsQuery);
  const [isCreating, setIsCreating] = useState(false);
  const setGameInCollection = useMutation({
    mutationFn: (membership: CollectionMembership) =>
      window.estante.setGameInCollection({gameId, ...membership}),
  });

  return (
    <section className={styles.section} aria-labelledby={HEADING_ID}>
      <h4 id={HEADING_ID} className={styles.sectionHeading}>
        {messages.collections.heading}
      </h4>
      <div className={chipStyles.chips}>
        {collections.data?.map(({id, name, gameIds}) => (
          <ToggleButton
            key={id}
            className={chipStyles.chip}
            isSelected={gameIds.includes(gameId)}
            onChange={isInCollection => {
              setGameInCollection.mutate({collectionId: id, isInCollection});
            }}
          >
            <Icon name="check" className={chipStyles.check} />
            <span className={chipStyles.chipText}>{name}</span>
          </ToggleButton>
        ))}
        <Button
          className={chipStyles.chip}
          onPress={() => {
            setIsCreating(true);
          }}
        >
          <Icon name="add" className={chipStyles.chipIcon} />
          {messages.collections.create}
        </Button>
      </div>
      {isCreating && (
        <CollectionNameDialog
          title={messages.collections.create}
          submitLabel={messages.collections.confirmCreate}
          initialName=""
          saveName={name => window.estante.createGameCollection({gameId, name})}
          onClose={() => {
            setIsCreating(false);
          }}
        />
      )}
    </section>
  );
}
