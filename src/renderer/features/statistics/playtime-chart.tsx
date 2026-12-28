import {useState, type CSSProperties} from 'react';
import {ToggleButton} from 'react-aria-components';
import {messages} from '../../messages';
import type {PeriodKind} from './play-periods';
import {chartScale} from './play-statistics';
import styles from './playtime-chart.module.css';

export interface ChartDay {
  readonly date: Date;
  readonly isToday: boolean;
  readonly isFuture: boolean;
  readonly totalMilliseconds: number;
  // The time of the game being pointed at, or the whole day when there is none.
  readonly shownMilliseconds: number;
}

// Each new count makes every tank slosh again.
export interface ChartWave {
  readonly count: number;
  readonly isStaggered: boolean;
}

const staggerInMilliseconds: Record<PeriodKind, number> = {week: 55, month: 16};
const pointedDayGrowth: Record<PeriodKind, number> = {week: 1.2, month: 1.9};
const daysBetweenMonthLabels = 5;
const lastLabeledDayIndex = 25;

function dayLabel(kind: PeriodKind, {date, isToday}: ChartDay, index: number): string {
  if (kind === 'week') {
    return isToday ? messages.statistics.today : messages.statistics.dayOfWeek(date);
  }
  return index % daysBetweenMonthLabels === 0 && index <= lastLabeledDayIndex
    ? messages.statistics.dayOfMonth(date)
    : '';
}

function customProperties(properties: Record<`--${string}`, string | number>): CSSProperties {
  return properties;
}

interface LiquidProperties {
  className: string | undefined;
  share: number;
  waveKey: string;
}

function Liquid({className, share, waveKey}: LiquidProperties) {
  return (
    <span
      className={className}
      data-empty={share === 0 || undefined}
      style={customProperties({'--share': share})}
    >
      {/* A new key plays the wave from its beginning. */}
      <svg key={waveKey} className={styles.wave} viewBox="0 0 200 20" preserveAspectRatio="none">
        <path d="M0 10Q25 0 50 10T100 10T150 10T200 10V80H0Z" />
      </svg>
      <span className={styles.liquidBody} />
    </span>
  );
}

interface DayTankProperties {
  kind: PeriodKind;
  day: ChartDay;
  index: number;
  topMilliseconds: number;
  wave: ChartWave;
  growth: number;
  isPointed: boolean;
  isSelected: boolean;
  isDimmed: boolean;
  onPoint: () => void;
  onSelectedChange: (isSelected: boolean) => void;
}

function DayTank({
  kind,
  day,
  index,
  topMilliseconds,
  wave,
  growth,
  isPointed,
  isSelected,
  isDimmed,
  onPoint,
  onSelectedChange,
}: DayTankProperties) {
  const [touch, setTouch] = useState({waveCount: wave.count, count: 0});
  const isTouched = touch.count > 0 && touch.waveCount === wave.count;
  const entranceDelay = `${String(index * staggerInMilliseconds[kind])}ms`;
  const waveKey = `${String(wave.count)}-${String(isTouched ? touch.count : 0)}`;

  function point(): void {
    if (!isPointed) {
      setTouch({waveCount: wave.count, count: touch.count + 1});
    }
    onPoint();
  }

  return (
    <ToggleButton
      className={styles.day}
      style={customProperties({
        '--growth': growth,
        '--entrance-delay': entranceDelay,
        '--level-delay': wave.isStaggered ? entranceDelay : '0ms',
        '--wave-delay': wave.isStaggered && !isTouched ? entranceDelay : '0ms',
      })}
      data-pointed={isPointed || undefined}
      data-dimmed={isDimmed || undefined}
      data-future={day.isFuture || undefined}
      data-today={day.isToday || undefined}
      aria-label={messages.statistics.playedOn(day.date, day.totalMilliseconds)}
      isDisabled={day.totalMilliseconds === 0}
      isSelected={isSelected}
      onChange={onSelectedChange}
      onHoverStart={point}
      onFocus={point}
    >
      <span className={styles.tank}>
        <Liquid
          className={styles.dayTotal}
          share={day.totalMilliseconds / topMilliseconds}
          waveKey={waveKey}
        />
        <Liquid
          className={styles.shownTime}
          share={day.shownMilliseconds / topMilliseconds}
          waveKey={waveKey}
        />
      </span>
      <span className={styles.dayLabel}>{dayLabel(kind, day, index)}</span>
    </ToggleButton>
  );
}

interface PlaytimeChartProperties {
  kind: PeriodKind;
  days: readonly ChartDay[];
  selectedDayIndex: number | undefined;
  wave: ChartWave;
  onSelectDay: (dayIndex: number | undefined) => void;
}

export function PlaytimeChart({
  kind,
  days,
  selectedDayIndex,
  wave,
  onSelectDay,
}: PlaytimeChartProperties) {
  const [touchedDayIndex, setTouchedDayIndex] = useState<number>();
  const {topMilliseconds, markedHours} = chartScale(
    Math.max(...days.map(day => day.totalMilliseconds)),
  );
  const topHours = markedHours.at(-1) ?? 1;
  const touchedDay = touchedDayIndex === undefined ? undefined : days[touchedDayIndex];
  const pointedDayIndex =
    touchedDay === undefined || touchedDay.totalMilliseconds === 0
      ? selectedDayIndex
      : touchedDayIndex;

  const growths = days.map((day, index) =>
    index === pointedDayIndex ? pointedDayGrowth[kind] : 1,
  );
  const shownTimes = days.map(day => day.shownMilliseconds);
  const highestTime = Math.max(...shownTimes);
  const bubbleDayIndex = pointedDayIndex ?? shownTimes.indexOf(highestTime);
  const bubbleTime = shownTimes[bubbleDayIndex] ?? 0;
  const growthBefore = growths.slice(0, bubbleDayIndex).reduce((total, each) => total + each, 0);
  const totalGrowth = growths.reduce((total, each) => total + each, 0);
  const bubbleCenter = (growthBefore + (growths[bubbleDayIndex] ?? 1) / 2) / totalGrowth;

  function stopPointing(): void {
    setTouchedDayIndex(undefined);
  }

  return (
    <div className={styles.chart} data-period={kind} onMouseLeave={stopPointing}>
      {markedHours.map((hours, index) => (
        <div
          key={index}
          className={styles.mark}
          style={customProperties({'--share': hours / topHours})}
          aria-hidden="true"
        >
          {hours > 0 && (
            <span className={styles.markLabel}>{messages.statistics.hours(hours)}</span>
          )}
        </div>
      ))}
      <div
        className={styles.days}
        role="group"
        aria-label={messages.statistics.playtimeByDay}
        onBlur={stopPointing}
      >
        {days.map((day, index) => (
          // The same tanks stay from one period to the next, so their liquid moves to its new level.
          <DayTank
            key={index}
            kind={kind}
            day={day}
            index={index}
            topMilliseconds={topMilliseconds}
            wave={wave}
            growth={growths[index] ?? 1}
            isPointed={index === pointedDayIndex}
            isSelected={index === selectedDayIndex}
            isDimmed={selectedDayIndex !== undefined && index !== selectedDayIndex}
            onPoint={() => {
              setTouchedDayIndex(index);
            }}
            onSelectedChange={isSelected => {
              onSelectDay(isSelected ? index : undefined);
            }}
          />
        ))}
        <span
          className={styles.bubble}
          style={customProperties({
            '--center': `${String(bubbleCenter * 100)}%`,
            '--share': bubbleTime / topMilliseconds,
          })}
          data-hidden={days.every(day => day.totalMilliseconds === 0) || undefined}
          aria-hidden="true"
        >
          {bubbleTime === 0
            ? messages.statistics.notPlayed
            : messages.statistics.playedTime(bubbleTime)}
        </span>
      </div>
    </div>
  );
}
