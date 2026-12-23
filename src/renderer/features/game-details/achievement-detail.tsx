import {useEffect, useId, useRef, useState} from 'react';
import {TooltipTrigger} from 'react-aria-components';
import type {Achievement} from '../../../shared/model/achievement';
import {Button} from '../../components/button';
import {Checkbox} from '../../components/checkbox';
import {classNames} from '../../components/class-names';
import {Icon} from '../../components/icon';
import {IconButton} from '../../components/icon-button';
import {PlainTooltip} from '../../components/plain-tooltip';
import {messages} from '../../messages';
import {storeIconNames} from '../games/store-icon-names';
import styles from './achievement-detail.module.css';
import {isAchieved, isConcealed, isRare} from './achievement-groups';
import {AchievementMedal} from './achievement-medal';

const achievementMessages = messages.achievements;

type FactTone = 'achieved' | 'hidden' | 'rare' | 'plain';

interface FactProperties {
  iconName: string;
  tone: FactTone;
  text: string;
}

function Fact({iconName, tone, text}: FactProperties) {
  return (
    <li className={classNames(styles.fact, styles[tone])}>
      <Icon name={iconName} className={styles.factIcon} />
      {text}
    </li>
  );
}

function OriginFact({achievement: {markedAt, steamUnlock}}: {achievement: Achievement}) {
  if (steamUnlock !== null) {
    return (
      <Fact
        iconName={storeIconNames.steam}
        tone="achieved"
        text={achievementMessages.unlockedInSteam(steamUnlock.unlockedAt)}
      />
    );
  }
  return markedAt === null ? null : (
    <Fact iconName="edit" tone="achieved" text={achievementMessages.markedByYou(markedAt)} />
  );
}

function HiddenFact({achievement}: {achievement: Achievement}) {
  if (!achievement.isHidden) {
    return null;
  }
  return isAchieved(achievement) ? (
    <Fact iconName="lock_open" tone="hidden" text={achievementMessages.wasHidden} />
  ) : (
    <Fact iconName="visibility" tone="hidden" text={achievementMessages.revealedByYou} />
  );
}

function RarityFact({achievement}: {achievement: Achievement}) {
  const {playerPercentage} = achievement;
  if (playerPercentage === null) {
    return null;
  }
  return isRare(achievement) ? (
    <Fact
      iconName="auto_awesome"
      tone="rare"
      text={achievementMessages.rarePlayerPercentage(playerPercentage)}
    />
  ) : (
    <Fact
      iconName="group"
      tone="plain"
      text={achievementMessages.playerPercentage(playerPercentage)}
    />
  );
}

interface AchievementDetailProperties {
  achievement: Achievement;
  onMark: (isMarked: boolean) => void;
  onReveal: (isRevealed: boolean) => void;
}

export function AchievementDetail({achievement, onMark, onReveal}: AchievementDetailProperties) {
  const nameId = useId();
  const detailReference = useRef<HTMLDivElement>(null);
  const isNowConcealed = isConcealed(achievement);
  const wasConcealedReference = useRef(isNowConcealed);
  const [startedConcealed] = useState(isNowConcealed);

  // The pressed button is gone once the achievement is revealed or concealed, and the focus goes with it.
  useEffect(() => {
    if (wasConcealedReference.current === isNowConcealed) {
      return;
    }
    wasConcealedReference.current = isNowConcealed;
    const isFocusLost = document.activeElement === null || document.activeElement === document.body;
    if (isFocusLost) {
      detailReference.current?.focus();
    }
  }, [isNowConcealed]);

  return (
    <div
      ref={detailReference}
      className={styles.detail}
      role="group"
      aria-labelledby={nameId}
      tabIndex={-1}
      data-rare={isRare(achievement) || undefined}
      data-just-revealed={(startedConcealed && !isNowConcealed) || undefined}
    >
      <AchievementMedal achievement={achievement} hasSparkles className={styles.medal} />
      <div className={styles.text}>
        <h5 id={nameId} className={styles.name}>
          {isNowConcealed ? achievementMessages.concealedName : achievement.name}
        </h5>
        {isNowConcealed ? (
          <>
            <p className={styles.description}>{achievementMessages.concealedDescription}</p>
            <div className={styles.reveal}>
              <Button
                variant="tertiary"
                iconName="visibility"
                onPress={() => {
                  onReveal(true);
                }}
              >
                {achievementMessages.reveal}
              </Button>
            </div>
          </>
        ) : (
          <>
            {achievement.description !== null && (
              <p className={styles.description}>{achievement.description}</p>
            )}
            <ul className={styles.facts}>
              <OriginFact achievement={achievement} />
              <HiddenFact achievement={achievement} />
              <RarityFact achievement={achievement} />
            </ul>
          </>
        )}
      </div>
      {!isNowConcealed && (
        <div className={styles.controls}>
          {achievement.isHidden && !isAchieved(achievement) && (
            <TooltipTrigger delay={500}>
              <IconButton
                variant="standard"
                iconName="visibility_off"
                aria-label={achievementMessages.concealAgain}
                onPress={() => {
                  onReveal(false);
                }}
              />
              <PlainTooltip placement="bottom">{achievementMessages.concealAgain}</PlainTooltip>
            </TooltipTrigger>
          )}
          {achievement.steamUnlock === null && (
            <Checkbox
              className={styles.mark}
              aria-label={achievementMessages.achieved}
              isSelected={achievement.markedAt !== null}
              onChange={onMark}
            />
          )}
        </div>
      )}
    </div>
  );
}
