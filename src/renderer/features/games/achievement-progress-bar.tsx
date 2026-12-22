import {ProgressBar} from 'react-aria-components';
import type {AchievementProgress} from '../../../shared/model/achievement';
import {classNames} from '../../components/class-names';
import {messages} from '../../messages';
import styles from './achievement-progress-bar.module.css';

interface AchievementProgressBarProperties {
  progress: AchievementProgress;
  className?: string | undefined;
}

export function AchievementProgressBar({progress, className}: AchievementProgressBarProperties) {
  return (
    <ProgressBar
      className={classNames(styles.track, className)}
      aria-label={messages.achievements.progress}
      value={progress.achievedCount}
      maxValue={progress.totalCount}
      valueLabel={messages.achievements.progressValue(progress)}
    >
      {({percentage = 0}) => (
        <span className={styles.indicator} style={{width: `${String(percentage)}%`}} />
      )}
    </ProgressBar>
  );
}
