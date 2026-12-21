import {useState} from 'react';
import {Button} from 'react-aria-components';
import type {GameMetadata, GameSummary, Playtime} from '../../../shared/model/game';
import {useCurrentTime} from '../../components/use-current-time';
import {messages} from '../../messages';
import {MetadataSourceLink} from '../games/metadata-source-link';
import styles from './game-information.module.css';

interface Fact {
  label: string;
  value: string;
}

function FactList({facts}: {facts: readonly Fact[]}) {
  return (
    <dl className={styles.facts}>
      {facts.map(({label, value}) => (
        <div key={label} className={styles.fact}>
          <dt className={styles.factLabel}>{label}</dt>
          <dd className={styles.factValue}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function informationRows(metadata: GameMetadata): Fact[] {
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
      <FactList facts={informationRows(metadata)} />
      <MetadataSourceLink game={game} />
    </section>
  );
}

const activityMessages = messages.gameActivity;

function activityRows(playtime: Playtime, now: Date): Fact[] {
  const rows = [
    {
      label: activityMessages.playtime,
      value: activityMessages.playDuration(playtime.totalMilliseconds),
    },
  ];
  if (playtime.lastPlayedAt !== null) {
    rows.push({
      label: activityMessages.lastPlayed,
      value: activityMessages.lastPlayedDay(playtime.lastPlayedAt, now),
    });
  }
  if (playtime.lastSessionMilliseconds !== null) {
    rows.push({
      label: activityMessages.lastSession,
      value: activityMessages.playDuration(playtime.lastSessionMilliseconds),
    });
  }
  rows.push({
    label: activityMessages.sessions,
    value: activityMessages.sessionCount(playtime.sessionCount),
  });
  return rows;
}

export function GameActivity({playtime}: {playtime: Playtime}) {
  const now = useCurrentTime();

  return (
    <section className={styles.section} aria-labelledby="game-activity-heading">
      <h4 id="game-activity-heading" className={styles.heading}>
        {activityMessages.heading}
      </h4>
      {playtime.sessionCount === 0 ? (
        <p className={styles.description}>{activityMessages.notPlayedYet}</p>
      ) : (
        <FactList facts={activityRows(playtime, now)} />
      )}
    </section>
  );
}
