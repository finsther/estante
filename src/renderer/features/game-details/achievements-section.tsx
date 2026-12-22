import {useQuery} from '@tanstack/react-query';
import {useState} from 'react';
import type {Achievement, AchievementProgress} from '../../../shared/model/achievement';
import type {GameSummary} from '../../../shared/model/game';
import {gameAchievementsQuery} from '../../api/library-queries';
import {Button} from '../../components/button';
import {Checkbox} from '../../components/checkbox';
import {Icon} from '../../components/icon';
import {messages} from '../../messages';
import {AchievementProgressBar} from '../games/achievement-progress-bar';
import {storeIconNames} from '../games/store-icon-names';
import styles from './achievements-section.module.css';
import {useMarkAchievement} from './use-mark-achievement';

const achievementMessages = messages.achievements;
const COLLAPSED_ACHIEVEMENT_COUNT = 5;

function isAchieved({markedAt, steamUnlock}: Achievement): boolean {
  return markedAt !== null || steamUnlock !== null;
}

function AchievementOrigin({achievement: {markedAt, steamUnlock}}: {achievement: Achievement}) {
  if (steamUnlock !== null) {
    return (
      <span className={styles.origin}>
        <Icon name={storeIconNames.steam} className={styles.originIcon} />
        {achievementMessages.unlockedInSteam(steamUnlock.unlockedAt)}
      </span>
    );
  }
  return markedAt === null ? null : (
    <span className={styles.origin}>
      <Icon name="edit" className={styles.originIcon} />
      {achievementMessages.markedByYou(markedAt)}
    </span>
  );
}

interface AchievementRowProperties {
  achievement: Achievement;
  onMark: (isMarked: boolean) => void;
}

function AchievementRow({achievement, onMark}: AchievementRowProperties) {
  return (
    <li>
      <Checkbox
        className={styles.achievement}
        isSelected={isAchieved(achievement)}
        isReadOnly={achievement.steamUnlock !== null}
        onChange={onMark}
      >
        <span className={styles.text}>
          <span className={styles.name}>{achievement.name}</span>
          {achievement.description !== null && (
            <span className={styles.description}>{achievement.description}</span>
          )}
          <AchievementOrigin achievement={achievement} />
        </span>
      </Checkbox>
    </li>
  );
}

function Progress({progress}: {progress: AchievementProgress}) {
  return (
    <div className={styles.progress}>
      <span className={styles.progressLabel} aria-hidden="true">
        {achievementMessages.progress}
      </span>
      <span className={styles.progressValue} aria-hidden="true">
        {achievementMessages.progressValue(progress)}
      </span>
      <AchievementProgressBar progress={progress} className={styles.progressBar} />
    </div>
  );
}

interface AchievementChecklistProperties {
  game: GameSummary;
  achievements: readonly Achievement[];
}

function AchievementChecklist({game, achievements}: AchievementChecklistProperties) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [areHiddenShown, setAreHiddenShown] = useState(false);
  const markAchievement = useMarkAchievement();
  const hiddenCount = achievements.filter(
    achievement => achievement.isHidden && !isAchieved(achievement),
  ).length;
  const listed = areHiddenShown
    ? achievements
    : achievements.filter(achievement => !achievement.isHidden || isAchieved(achievement));
  const shown = isExpanded ? listed : listed.slice(0, COLLAPSED_ACHIEVEMENT_COUNT);

  return (
    <>
      <Progress
        progress={{
          achievedCount: achievements.filter(isAchieved).length,
          totalCount: achievements.length,
        }}
      />
      <p className={styles.help}>{achievementMessages.help[game.store]}</p>
      <ul className={styles.achievements}>
        {shown.map(achievement => (
          <AchievementRow
            key={achievement.id}
            achievement={achievement}
            onMark={isMarked => {
              markAchievement.mutate({gameId: game.id, achievementId: achievement.id, isMarked});
            }}
          />
        ))}
      </ul>
      <div className={styles.actions}>
        {listed.length > COLLAPSED_ACHIEVEMENT_COUNT && (
          <Button
            variant="text"
            iconName={isExpanded ? 'expand_less' : 'expand_more'}
            aria-expanded={isExpanded}
            onPress={() => {
              setIsExpanded(!isExpanded);
            }}
          >
            {isExpanded
              ? achievementMessages.showFewer
              : achievementMessages.showAll(listed.length)}
          </Button>
        )}
        {hiddenCount > 0 && (
          <Button
            variant="text"
            iconName={areHiddenShown ? 'visibility_off' : 'visibility'}
            onPress={() => {
              setAreHiddenShown(!areHiddenShown);
              setIsExpanded(true);
            }}
          >
            {areHiddenShown
              ? achievementMessages.hideHidden
              : achievementMessages.showHidden(hiddenCount)}
          </Button>
        )}
      </div>
    </>
  );
}

export function AchievementsSection({game}: {game: GameSummary}) {
  const {data: list} = useQuery(gameAchievementsQuery(game.id));
  if (list === undefined) {
    return null;
  }

  return (
    <section className={styles.section} aria-labelledby="game-achievements-heading">
      <h4 id="game-achievements-heading" className={styles.heading}>
        {achievementMessages.heading}
      </h4>
      {list.achievements.length === 0 ? (
        <p className={styles.noList}>{achievementMessages.noList[list.status]}</p>
      ) : (
        <AchievementChecklist game={game} achievements={list.achievements} />
      )}
    </section>
  );
}
