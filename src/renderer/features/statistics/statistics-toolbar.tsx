import {ToggleButton, ToggleButtonGroup} from 'react-aria-components';
import {Button} from '../../components/button';
import {IconButton} from '../../components/icon-button';
import {messages} from '../../messages';
import {addDays, periodKinds, type Period, type PeriodKind} from './play-periods';
import styles from './statistics-toolbar.module.css';

interface StatisticsToolbarProperties {
  period: Period;
  isFirstPeriod: boolean;
  isCurrentPeriod: boolean;
  isDaySelected: boolean;
  onKindChange: (kind: PeriodKind) => void;
  onShowPrevious: () => void;
  onShowNext: () => void;
  onShowCurrent: () => void;
  onShowWholePeriod: () => void;
}

export function StatisticsToolbar({
  period: {kind, start, end},
  isFirstPeriod,
  isCurrentPeriod,
  isDaySelected,
  onKindChange,
  onShowPrevious,
  onShowNext,
  onShowCurrent,
  onShowWholePeriod,
}: StatisticsToolbarProperties) {
  const dates = messages.statistics.dates(kind, start, addDays(end, -1));

  return (
    <div className={styles.toolbar}>
      <ToggleButtonGroup
        className={styles.kinds}
        aria-label={messages.statistics.period}
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[kind]}
        onSelectionChange={selectedKeys => {
          const selectedKind = periodKinds.find(periodKind => selectedKeys.has(periodKind));
          if (selectedKind !== undefined) {
            onKindChange(selectedKind);
          }
        }}
      >
        {periodKinds.map(periodKind => (
          <ToggleButton key={periodKind} id={periodKind} className={styles.kind}>
            {messages.statistics.periods[periodKind]}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <div className={styles.dates}>
        <IconButton
          variant="standard"
          iconName="chevron_left"
          aria-label={messages.statistics.previous[kind]}
          isDisabled={isFirstPeriod}
          onPress={onShowPrevious}
        />
        <h2 className={styles.datesTitle} aria-live="polite">
          <span key={dates} className={styles.renewedText}>
            {dates}
          </span>
        </h2>
        <IconButton
          variant="standard"
          iconName="chevron_right"
          aria-label={messages.statistics.next[kind]}
          isDisabled={isCurrentPeriod}
          onPress={onShowNext}
        />
      </div>
      {isDaySelected && (
        <Button variant="text" onPress={onShowWholePeriod}>
          {messages.statistics.showWhole[kind]}
        </Button>
      )}
      {!isDaySelected && !isCurrentPeriod && (
        <Button variant="text" onPress={onShowCurrent}>
          {messages.statistics.goToCurrent[kind]}
        </Button>
      )}
    </div>
  );
}
