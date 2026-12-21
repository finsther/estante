import {useState} from 'react';
import {Button} from 'react-aria-components';
import type {GameMetadata, GameSummary} from '../../../shared/model/game';
import {messages} from '../../messages';
import {MetadataSourceLink} from '../games/metadata-source-link';
import styles from './game-information.module.css';

function informationRows(metadata: GameMetadata): {label: string; value: string}[] {
  const rows = [];
  if (metadata.genres.length > 0) {
    rows.push({
      label: messages.gameMetadata.genres,
      value: messages.gameMetadata.genreList(metadata.genres),
    });
  }
  if (metadata.developers.length > 0) {
    rows.push({
      label: messages.gameMetadata.developers,
      value: messages.gameMetadata.developerList(metadata.developers),
    });
  }
  if (metadata.releaseYear !== null) {
    rows.push({label: messages.gameMetadata.releaseYear, value: String(metadata.releaseYear)});
  }
  if (metadata.rating !== null) {
    rows.push({
      label: messages.gameMetadata.rating,
      value: messages.gameMetadata.ratingValue(metadata.rating),
    });
  }
  return rows;
}

function GameDescription({description}: {description: string}) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <>
      <p className={isExpanded ? styles.description : styles.clampedDescription}>{description}</p>
      <Button
        className={styles.toggle}
        aria-expanded={isExpanded}
        onPress={() => {
          setIsExpanded(!isExpanded);
        }}
      >
        {isExpanded ? messages.gameMetadata.showLess : messages.gameMetadata.showMore}
      </Button>
    </>
  );
}

export function GameInformation({game}: {game: GameSummary}) {
  const {metadata} = game;
  if (metadata === null) {
    return null;
  }

  return (
    <section className={styles.section} aria-labelledby="game-information-heading">
      <h4 id="game-information-heading" className={styles.heading}>
        {messages.gameMetadata.informationHeading}
      </h4>
      {metadata.description !== null && <GameDescription description={metadata.description} />}
      <dl className={styles.facts}>
        {informationRows(metadata).map(({label, value}) => (
          <div key={label} className={styles.fact}>
            <dt className={styles.factLabel}>{label}</dt>
            <dd className={styles.factValue}>{value}</dd>
          </div>
        ))}
      </dl>
      <MetadataSourceLink game={game} />
    </section>
  );
}
