import {useLayoutEffect, useRef, useState, type CSSProperties} from 'react';
import {ToggleButton} from 'react-aria-components';
import {messages} from '../../messages';
import {LiquidCanvas, type LiquidChart} from './liquid-canvas';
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

interface DayButtonProperties {
  kind: PeriodKind;
  day: ChartDay;
  index: number;
  isSelected: boolean;
  onPoint: () => void;
  onSelectedChange: (isSelected: boolean) => void;
}

function DayButton({kind, day, index, isSelected, onPoint, onSelectedChange}: DayButtonProperties) {
  return (
    <ToggleButton
      className={styles.day}
      data-today={day.isToday || undefined}
      aria-label={messages.statistics.playedOn(day.date, day.totalMilliseconds)}
      isDisabled={day.totalMilliseconds === 0}
      isSelected={isSelected}
      onChange={onSelectedChange}
      onHoverStart={onPoint}
      onFocus={onPoint}
    >
      <span className={styles.dayLabel}>{dayLabel(kind, day, index)}</span>
    </ToggleButton>
  );
}

function useLiquidCanvas(chart: LiquidChart) {
  const canvasReference = useRef<HTMLCanvasElement>(null);
  const bubbleReference = useRef<HTMLSpanElement>(null);
  const liquidReference = useRef<LiquidCanvas>(undefined);

  useLayoutEffect(() => {
    const canvas = canvasReference.current;
    const context = canvas?.getContext('2d') ?? null;
    if (canvas === null || context === null || bubbleReference.current === null) {
      return;
    }
    const liquid = new LiquidCanvas(canvas, context, bubbleReference.current);
    liquidReference.current = liquid;
    return () => {
      liquid.destroy();
    };
  }, []);

  useLayoutEffect(() => {
    liquidReference.current?.show(chart);
  });

  return {canvasReference, bubbleReference};
}

interface PlaytimeChartProperties {
  kind: PeriodKind;
  days: readonly ChartDay[];
  selectedDayIndex: number | undefined;
  onSelectDay: (dayIndex: number | undefined) => void;
}

export function PlaytimeChart({
  kind,
  days,
  selectedDayIndex,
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

  const shownTimes = days.map(day => day.shownMilliseconds);
  const bubbleDayIndex = pointedDayIndex ?? shownTimes.indexOf(Math.max(...shownTimes));
  const bubbleTime = shownTimes[bubbleDayIndex] ?? 0;
  const {canvasReference, bubbleReference} = useLiquidCanvas({
    kind,
    periodStart: days[0]?.date.getTime() ?? 0,
    days: days.map(({totalMilliseconds, shownMilliseconds, isFuture}) => ({
      total: totalMilliseconds / topMilliseconds,
      shown: shownMilliseconds / topMilliseconds,
      isFuture,
    })),
    pointedDayIndex,
    selectedDayIndex,
    bubbleDayIndex,
  });

  function stopPointing(): void {
    setTouchedDayIndex(undefined);
  }

  return (
    <div className={styles.chart} data-period={kind} onMouseLeave={stopPointing}>
      {markedHours.map((hours, index) => (
        <div
          key={index}
          className={styles.mark}
          style={{'--share': hours / topHours} as CSSProperties}
          aria-hidden="true"
        >
          {hours > 0 && (
            <span className={styles.markLabel}>{messages.statistics.hours(hours)}</span>
          )}
        </div>
      ))}
      <div className={styles.tanks} aria-hidden="true">
        <canvas ref={canvasReference} className={styles.liquid} />
        <span
          ref={bubbleReference}
          className={styles.bubble}
          data-hidden={days.every(day => day.totalMilliseconds === 0) || undefined}
        >
          {bubbleTime === 0
            ? messages.statistics.notPlayed
            : messages.statistics.playedTime(bubbleTime)}
        </span>
      </div>
      <div
        className={styles.days}
        role="group"
        aria-label={messages.statistics.playtimeByDay}
        onBlur={stopPointing}
      >
        {days.map((day, index) => (
          <DayButton
            key={index}
            kind={kind}
            day={day}
            index={index}
            isSelected={index === selectedDayIndex}
            onPoint={() => {
              setTouchedDayIndex(index);
            }}
            onSelectedChange={isSelected => {
              onSelectDay(isSelected ? index : undefined);
            }}
          />
        ))}
      </div>
    </div>
  );
}
