import {useLayoutEffect, useRef, useState} from 'react';
import {Button} from 'react-aria-components';
import type {GameSummary, Playtime} from '../../../shared/model/game';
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

function informationRows(game: GameSummary): Fact[] {
  const rows = [];
  if (game.genres.length > 0) {
    rows.push({
      label: messages.gameMetadata.genres,
      value: messages.gameMetadata.genreList(game.genres),
    });
  }
  if (game.developers.length > 0) {
    rows.push({
      label: messages.gameMetadata.developers,
      value: messages.gameMetadata.developerList(game.developers),
    });
  }
  if (game.releaseYear !== null) {
    rows.push({label: messages.gameMetadata.releaseYear, value: String(game.releaseYear)});
  }
  if (game.metadata !== null && game.metadata.rating !== null) {
    rows.push({
      label: messages.gameMetadata.rating,
      value: messages.gameMetadata.ratingValue(game.metadata.rating),
    });
  }
  return rows;
}

function GameDescription({description}: {description: string}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isCut, setIsCut] = useState(false);
  const textReference = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    const text = textReference.current;
    if (text === null || isExpanded) {
      return;
    }
    const measure = () => {
      setIsCut(text.scrollHeight > text.clientHeight);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
    };
  }, [description, isExpanded]);

  return (
    <>
      <p
        ref={textReference}
        className={isExpanded ? styles.description : styles.clampedDescription}
      >
        {description}
      </p>
      {isCut && (
        <Button
          className={styles.toggle}
          aria-expanded={isExpanded}
          onPress={() => {
            setIsExpanded(!isExpanded);
          }}
        >
          {isExpanded ? messages.gameMetadata.showLess : messages.gameMetadata.showMore}
        </Button>
      )}
    </>
  );
}

export function GameInformation({game}: {game: GameSummary}) {
  const facts = informationRows(game);
  if (facts.length === 0 && game.description === null && game.metadata === null) {
    return null;
  }

  return (
    <section className={styles.section} aria-labelledby="game-information-heading">
      <h4 id="game-information-heading" className={styles.heading}>
        {messages.gameMetadata.informationHeading}
      </h4>
      {game.description !== null && <GameDescription description={game.description} />}
      {facts.length > 0 && <FactList facts={facts} />}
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
