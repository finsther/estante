import {useId} from 'react';
import type {Achievement} from '../../../shared/model/achievement';
import {classNames} from '../../components/class-names';
import {expressiveShapePaths, type ExpressiveShapeName} from '../../components/expressive-shape';
import {Icon} from '../../components/icon';
import {isConcealed, isRare} from './achievement-groups';
import styles from './achievement-medal.module.css';

type MedalTone = 'steam' | 'marked' | 'pending' | 'revealed' | 'concealed';

const toneIconNames: Record<MedalTone, string> = {
  steam: 'trophy',
  marked: 'check',
  pending: 'trophy',
  revealed: 'trophy',
  concealed: 'question_mark',
};

function toneOf(achievement: Achievement): MedalTone {
  if (achievement.steamUnlock !== null) {
    return 'steam';
  }
  if (achievement.markedAt !== null) {
    return 'marked';
  }
  if (!achievement.isHidden) {
    return 'pending';
  }
  return isConcealed(achievement) ? 'concealed' : 'revealed';
}

interface MedalProperties {
  shape: ExpressiveShapeName;
  tone: MedalTone;
  isRare?: boolean;
  hasSparkles?: boolean;
  iconName?: string;
  className?: string | undefined;
}

export function Medal({
  shape,
  tone,
  isRare = false,
  hasSparkles = false,
  iconName,
  className,
}: MedalProperties) {
  const id = useId();
  const goldId = `${id}gold`;
  const shineId = `${id}shine`;
  const outlineId = `${id}outline`;
  const isShining = isRare && (tone === 'steam' || tone === 'marked');
  const path = expressiveShapePaths[shape];

  return (
    <span
      className={classNames(styles.medal, className)}
      data-tone={tone}
      data-rare={isRare || undefined}
      aria-hidden="true"
    >
      {isShining && <span className={styles.glow} />}
      <svg className={styles.shape} viewBox="0 0 100 100">
        {isShining && (
          <defs>
            <linearGradient id={goldId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" className={styles.goldLight} />
              <stop offset="0.45" className={styles.gold} />
              <stop offset="1" className={styles.goldShade} />
            </linearGradient>
            <linearGradient id={shineId}>
              <stop offset="0" className={styles.shineEdge} />
              <stop offset="0.5" className={styles.shine} />
              <stop offset="1" className={styles.shineEdge} />
            </linearGradient>
            <clipPath id={outlineId}>
              <path d={path} />
            </clipPath>
          </defs>
        )}
        <path
          className={styles.outline}
          d={path}
          style={isShining && tone === 'steam' ? {fill: `url(#${goldId})`} : undefined}
        />
        {isShining && (
          <g clipPath={`url(#${outlineId})`}>
            <rect
              className={styles.reflection}
              x="30"
              y="-20"
              width="40"
              height="140"
              fill={`url(#${shineId})`}
            />
          </g>
        )}
      </svg>
      {iconName !== undefined && (
        <Icon name={iconName} isFilled={tone === 'steam'} className={styles.icon} />
      )}
      {isShining && hasSparkles && (
        <>
          <span className={styles.sparkle} />
          <span className={styles.sparkle} />
        </>
      )}
    </span>
  );
}

interface AchievementMedalProperties {
  achievement: Achievement;
  hasSparkles?: boolean;
  className?: string | undefined;
}

// The shape tells whether the achievement was hidden, and the color what became of it.
export function AchievementMedal({
  achievement,
  hasSparkles = false,
  className,
}: AchievementMedalProperties) {
  const tone = toneOf(achievement);

  return (
    <Medal
      shape={achievement.isHidden ? 'pentagon' : 'nineSidedCookie'}
      tone={tone}
      isRare={isRare(achievement)}
      hasSparkles={hasSparkles}
      iconName={toneIconNames[tone]}
      className={className}
    />
  );
}
