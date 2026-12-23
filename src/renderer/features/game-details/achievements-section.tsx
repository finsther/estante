import {useQuery} from '@tanstack/react-query';
import {useState} from 'react';
import {ListBox, ListBoxItem, ToggleButton, ToggleButtonGroup} from 'react-aria-components';
import type {Achievement, AchievementProgress} from '../../../shared/model/achievement';
import {gameAchievementsQuery} from '../../api/library-queries';
import {messages} from '../../messages';
import {AchievementProgressBar} from '../games/achievement-progress-bar';
import {AchievementDetail} from './achievement-detail';
import {
  achievementFilters,
  type AchievementFilter,
  groupAchievements,
  isAchieved,
  isConcealed,
  isRare,
} from './achievement-groups';
import {AchievementMedal, Medal} from './achievement-medal';
import styles from './achievements-section.module.css';
import {useMarkAchievement} from './use-mark-achievement';
import {useRevealAchievement} from './use-reveal-achievement';

const achievementMessages = messages.achievements;

type AchievementGroups = ReturnType<typeof groupAchievements>;

function Progress({progress}: {progress: AchievementProgress}) {
  return (
    <div className={styles.progress}>
      <p className={styles.count} aria-hidden="true">
        <strong className={styles.achievedCount}>
          {achievementMessages.achievedCount(progress.achievedCount)}
        </strong>
        {achievementMessages.totalCount(progress.totalCount)}
      </p>
      <span className={styles.percentage} aria-hidden="true">
        {achievementMessages.percentage(progress)}
      </span>
      <AchievementProgressBar progress={progress} className={styles.progressBar} />
    </div>
  );
}

interface FiltersProperties {
  groups: AchievementGroups;
  selectedFilter: AchievementFilter;
  onSelect: (filter: AchievementFilter) => void;
}

function Filters({groups, selectedFilter, onSelect}: FiltersProperties) {
  return (
    <ToggleButtonGroup
      className={styles.filters}
      aria-label={achievementMessages.filtersLabel}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[selectedFilter]}
      onSelectionChange={keys => {
        const filter = achievementFilters.find(candidate => keys.has(candidate));
        if (filter !== undefined) {
          onSelect(filter);
        }
      }}
    >
      {achievementFilters.map(filter => (
        <ToggleButton
          key={filter}
          id={filter}
          className={styles.filter}
          isDisabled={groups[filter].length === 0 && filter !== selectedFilter}
        >
          {achievementMessages.filters[filter]}{' '}
          <span className={styles.filterCount}>
            {achievementMessages.filterCount(groups[filter].length)}
          </span>
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

function labelInList(achievement: Achievement): string {
  return achievementMessages.achievementInList({
    name: isConcealed(achievement) ? achievementMessages.concealedName : achievement.name,
    isAchieved: isAchieved(achievement),
    isRare: isRare(achievement),
  });
}

interface WallProperties {
  achievements: readonly Achievement[];
  selectedId: string;
  onSelect: (achievementId: string) => void;
}

function Wall({achievements, selectedId, onSelect}: WallProperties) {
  return (
    <ListBox
      className={styles.wall}
      aria-label={achievementMessages.listLabel}
      layout="grid"
      items={achievements}
      selectionMode="single"
      selectionBehavior="replace"
      disallowEmptySelection
      selectedKeys={[selectedId]}
      onSelectionChange={selectedKeys => {
        const selected = achievements.find(
          ({id}) => selectedKeys !== 'all' && selectedKeys.has(id),
        );
        if (selected !== undefined) {
          onSelect(selected.id);
        }
      }}
    >
      {achievement => (
        <ListBoxItem
          className={styles.tile}
          aria-label={labelInList(achievement)}
          textValue={labelInList(achievement)}
        >
          <AchievementMedal achievement={achievement} className={styles.tileMedal} />
        </ListBoxItem>
      )}
    </ListBox>
  );
}

// What each medal means is already in the label of each achievement.
function Legend({hasRareAchievements}: {hasRareAchievements: boolean}) {
  const {legend} = achievementMessages;

  return (
    <ul className={styles.legend} aria-hidden="true">
      <li className={styles.legendEntry}>
        <Medal shape="nineSidedCookie" tone="steam" className={styles.legendMedal} />
        {legend.steam}
      </li>
      <li className={styles.legendEntry}>
        <Medal shape="nineSidedCookie" tone="marked" className={styles.legendMedal} />
        {legend.marked}
      </li>
      <li className={styles.legendEntry}>
        <Medal shape="nineSidedCookie" tone="pending" className={styles.legendMedal} />
        {legend.pending}
      </li>
      <li className={styles.legendEntry}>
        <Medal shape="pentagon" tone="concealed" className={styles.legendMedal} />
        {legend.concealed}
      </li>
      {hasRareAchievements && (
        <li className={styles.legendEntry}>
          <Medal shape="nineSidedCookie" tone="pending" isRare className={styles.legendMedal} />
          {legend.rare}
        </li>
      )}
    </ul>
  );
}

interface AchievementShowcaseProperties {
  gameId: number;
  achievements: readonly Achievement[];
}

function AchievementShowcase({gameId, achievements}: AchievementShowcaseProperties) {
  const groups = groupAchievements(achievements);
  const [filter, setFilter] = useState<AchievementFilter>('all');
  const [selectedId, setSelectedId] = useState((groups.pending[0] ?? groups.all[0])?.id);
  const markAchievement = useMarkAchievement();
  const revealAchievement = useRevealAchievement();
  const selected = achievements.find(({id}) => id === selectedId) ?? groups.all[0];

  function selectFilter(newFilter: AchievementFilter): void {
    setFilter(newFilter);
    const group = groups[newFilter];
    if (!group.some(({id}) => id === selected?.id)) {
      setSelectedId(group[0]?.id);
    }
  }

  return (
    <>
      <Progress
        progress={{achievedCount: groups.achieved.length, totalCount: achievements.length}}
      />
      <Filters groups={groups} selectedFilter={filter} onSelect={selectFilter} />
      {selected !== undefined && (
        <>
          <AchievementDetail
            key={selected.id}
            achievement={selected}
            onMark={isMarked => {
              markAchievement.mutate({gameId, achievementId: selected.id, isMarked});
            }}
            onReveal={isRevealed => {
              revealAchievement.mutate({gameId, achievementId: selected.id, isRevealed});
            }}
          />
          <Wall achievements={groups[filter]} selectedId={selected.id} onSelect={setSelectedId} />
        </>
      )}
      <Legend hasRareAchievements={achievements.some(isRare)} />
    </>
  );
}

export function AchievementsSection({gameId}: {gameId: number}) {
  const {data: list} = useQuery(gameAchievementsQuery(gameId));
  if (list === undefined) {
    return null;
  }

  return (
    <section className={styles.section} aria-labelledby="game-achievements-heading">
      <h4 id="game-achievements-heading" className={styles.heading}>
        {achievementMessages.heading}
      </h4>
      {list.achievements.length === 0 ? (
        <div className={styles.noList}>
          <Medal
            shape="nineSidedCookie"
            tone="pending"
            iconName="trophy"
            className={styles.noListMedal}
          />
          <p className={styles.noListText}>{achievementMessages.noList[list.status]}</p>
        </div>
      ) : (
        <AchievementShowcase gameId={gameId} achievements={list.achievements} />
      )}
    </section>
  );
}
