import {useQuery} from '@tanstack/react-query';
import {useNavigate} from '@tanstack/react-router';
import {useEffect, useState} from 'react';
import type {PlayedGame, PlayHistory, PlaySession} from '../../../shared/model/play-history';
import {gamesQuery, playHistoryQuery} from '../../api/library-queries';
import {Button} from '../../components/button';
import {ExpressiveShape} from '../../components/expressive-shape';
import {Icon} from '../../components/icon';
import {Page} from '../../components/page';
import {useSnackbarStore} from '../../components/snackbar-store';
import {useCurrentTime} from '../../components/use-current-time';
import {messages} from '../../messages';
import {useGameDetailsStore} from '../game-details/game-details-store';
import {useScreenColorStore} from '../games/screen-color-store';
import {colorImageUrl} from '../games/use-game-color-source';
import {CountedPlaytime} from './counted-playtime';
import {MostPlayedGames, type MostPlayedGame} from './most-played-games';
import {
  addDays,
  daysOf,
  nextPeriod,
  periodContaining,
  previousPeriod,
  sameElapsedPart,
  type Period,
  type PeriodKind,
} from './play-periods';
import {
  longestPlayed,
  playedTimesWithin,
  rankGames,
  sessionsWithin,
  totalPlayed,
} from './play-statistics';
import {PlaytimeChart, type ChartWave} from './playtime-chart';
import styles from './statistics-screen.module.css';
import {StatisticsToolbar} from './statistics-toolbar';

const millisecondsPerMinute = 60_000;

function NoHistory() {
  const navigate = useNavigate();

  return (
    <div className={styles.noHistory}>
      <span className={styles.noHistoryIcon}>
        <ExpressiveShape shape="nineSidedCookie" className={styles.noHistoryShape} />
        <Icon name="bar_chart" />
      </span>
      <h2 className={styles.noHistoryTitle}>{messages.statistics.noHistoryTitle}</h2>
      <p className={styles.noHistoryDescription}>{messages.statistics.noHistoryDescription}</p>
      <Button
        variant="filled"
        iconName="video_library"
        onPress={() => {
          void navigate({to: '/library'});
        }}
      >
        {messages.statistics.goToLibrary}
      </Button>
    </div>
  );
}

interface ComparisonProperties {
  sessions: readonly PlaySession[];
  period: Period;
  now: Date;
}

function Comparison({sessions, period, now}: ComparisonProperties) {
  const previousTime = totalPlayed(playedTimesWithin(sessions, sameElapsedPart(period, now)));
  if (previousTime === 0) {
    return null;
  }
  const difference = totalPlayed(playedTimesWithin(sessions, period)) - previousTime;
  const isCurrent = period.end > now;
  if (Math.abs(difference) < millisecondsPerMinute) {
    return (
      <>
        <Icon name="equal" className={styles.noteIcon} />
        {messages.statistics.samePlayed(period.kind, isCurrent)}
      </>
    );
  }
  return difference > 0 ? (
    <>
      <Icon name="arrow_upward" className={styles.noteIcon} />
      {messages.statistics.morePlayed(difference, period.kind, isCurrent)}
    </>
  ) : (
    <>
      <Icon name="arrow_downward" className={styles.noteIcon} />
      {messages.statistics.lessPlayed(-difference, period.kind, isCurrent)}
    </>
  );
}

function Fact({name, value}: {name: string; value: string}) {
  return (
    <div className={styles.fact}>
      <dt className={styles.factName}>{name}</dt>
      <dd className={styles.factValue}>{value}</dd>
    </div>
  );
}

interface StatisticsView {
  readonly kind: PeriodKind;
  // Undefined follows today, so the current period changes by itself at midnight.
  readonly date: Date | undefined;
  readonly selectedDayIndex: number | undefined;
  readonly highlightedGameId: number | undefined;
  readonly areAllGamesShown: boolean;
  readonly wave: ChartWave;
}

const currentWeek: StatisticsView = {
  kind: 'week',
  date: undefined,
  selectedDayIndex: undefined,
  highlightedGameId: undefined,
  areAllGamesShown: false,
  wave: {count: 0, isStaggered: true},
};

function useStatisticsView() {
  const [view, setView] = useState(currentWeek);

  return {
    view,
    showPeriod: (kind: PeriodKind, date: Date | undefined) => {
      setView(({wave}) => ({
        ...currentWeek,
        kind,
        date,
        wave: {count: wave.count + 1, isStaggered: true},
      }));
    },
    selectDay: (selectedDayIndex: number | undefined) => {
      setView(previous => ({...previous, selectedDayIndex, areAllGamesShown: false}));
    },
    showAllGames: (areAllGamesShown: boolean) => {
      setView(previous => ({...previous, areAllGamesShown}));
    },
    highlightGame: (highlightedGameId: number | undefined) => {
      setView(previous =>
        previous.highlightedGameId === highlightedGameId
          ? previous
          : {
              ...previous,
              highlightedGameId,
              wave: {count: previous.wave.count + 1, isStaggered: false},
            },
      );
    },
  };
}

function useOpenPlayedGame(): (game: PlayedGame) => void {
  const {data: libraryGames = []} = useQuery(gamesQuery);
  const openGameDetails = useGameDetailsStore(state => state.openGameDetails);
  const showMessage = useSnackbarStore(state => state.showMessage);

  return ({id, name}) => {
    if (libraryGames.some(game => game.id === id)) {
      openGameDetails(id);
    } else {
      showMessage(messages.statistics.gameNotInLibrary(name));
    }
  };
}

function useScreenColorOf(game: PlayedGame | undefined): void {
  const wearColorsOf = useScreenColorStore(state => state.wearColorsOf);
  const imageUrl = game === undefined ? undefined : colorImageUrl(game);
  useEffect(() => {
    wearColorsOf(imageUrl);
    return () => {
      wearColorsOf(undefined);
    };
  }, [imageUrl, wearColorsOf]);
}

interface StatisticsProperties {
  history: PlayHistory;
  firstPlayedAt: Date;
}

function Statistics({history: {sessions, games}, firstPlayedAt}: StatisticsProperties) {
  const now = useCurrentTime();
  const {view, showPeriod, selectDay, showAllGames, highlightGame} = useStatisticsView();
  const openPlayedGame = useOpenPlayedGame();

  const period = periodContaining(view.kind, view.date ?? now);
  const isCurrentPeriod = period.end > now;
  const periodSessions = sessionsWithin(sessions, period);
  const periodTimes = playedTimesWithin(periodSessions, period);
  const days = daysOf(period).map(date => {
    const playedTimes = playedTimesWithin(periodSessions, {start: date, end: addDays(date, 1)});
    const totalMilliseconds = totalPlayed(playedTimes);
    return {
      date,
      playedTimes,
      totalMilliseconds,
      isToday: date <= now && now < addDays(date, 1),
      isFuture: date > now,
      shownMilliseconds:
        view.highlightedGameId === undefined
          ? totalMilliseconds
          : totalPlayed(playedTimes.filter(({gameId}) => gameId === view.highlightedGameId)),
    };
  });
  const selectedDayIndex = days.findIndex(
    (day, index) => index === view.selectedDayIndex && day.totalMilliseconds > 0,
  );
  const selectedDay = days[selectedDayIndex];
  const shownTimes = selectedDay?.playedTimes ?? periodTimes;
  const shownTotal = totalPlayed(shownTimes);

  const mostPlayedGames = rankGames(shownTimes).flatMap((rankedGame): MostPlayedGame[] => {
    const game = games.find(({id}) => id === rankedGame.gameId);
    return game === undefined ? [] : [{...rankedGame, game}];
  });
  useScreenColorOf(mostPlayedGames[0]?.game);

  const scopeName =
    selectedDay === undefined
      ? messages.statistics.playtime
      : messages.statistics.dayName(selectedDay.date);

  return (
    <>
      <div className={styles.halo} />
      <Page
        title={messages.statistics.title}
        supportingText={messages.statistics.description}
        toolbar={
          <StatisticsToolbar
            period={period}
            isFirstPeriod={period.start <= firstPlayedAt}
            isCurrentPeriod={isCurrentPeriod}
            isDaySelected={selectedDay !== undefined}
            onKindChange={kind => {
              // A past month opens on its last week, the closest one to today.
              const date = kind === 'week' ? addDays(period.end, -1) : period.start;
              showPeriod(kind, isCurrentPeriod ? undefined : date);
            }}
            onShowPrevious={() => {
              showPeriod(period.kind, previousPeriod(period).start);
            }}
            onShowNext={() => {
              const {start, end} = nextPeriod(period);
              showPeriod(period.kind, end > now ? undefined : start);
            }}
            onShowCurrent={() => {
              showPeriod(period.kind, undefined);
            }}
            onShowWholePeriod={() => {
              selectDay(undefined);
            }}
          />
        }
      >
        <div className={styles.panels}>
          <section className={styles.playtime} aria-label={messages.statistics.playtime}>
            <div className={styles.summary}>
              <div className={styles.total}>
                <h3 key={scopeName} className={styles.scopeName}>
                  {scopeName}
                </h3>
                <CountedPlaytime milliseconds={shownTotal} />
                <p key={`${period.start.toISOString()} ${scopeName}`} className={styles.note}>
                  {selectedDay === undefined ? (
                    <Comparison sessions={sessions} period={period} now={now} />
                  ) : (
                    messages.statistics.shareOf[period.kind](shownTotal / totalPlayed(periodTimes))
                  )}
                </p>
              </div>
              <dl className={styles.facts}>
                <Fact
                  name={messages.statistics.sessions}
                  value={messages.statistics.sessionCount(shownTimes.length)}
                />
                {selectedDay === undefined && (
                  <Fact
                    name={messages.statistics.daysPlayed}
                    value={messages.statistics.dayCount(
                      days.filter(day => day.totalMilliseconds > 0).length,
                      days.length,
                    )}
                  />
                )}
                <Fact
                  name={messages.statistics.longestSession}
                  value={messages.statistics.playedTime(longestPlayed(shownTimes))}
                />
              </dl>
            </div>
            <PlaytimeChart
              kind={period.kind}
              days={days}
              selectedDayIndex={selectedDay === undefined ? undefined : selectedDayIndex}
              wave={view.wave}
              onSelectDay={selectDay}
            />
          </section>
          <MostPlayedGames
            games={mostPlayedGames}
            leaderLabel={
              messages.statistics.mostPlayedOf[selectedDay === undefined ? period.kind : 'day']
            }
            nothingPlayedText={messages.statistics.nothingPlayed[period.kind]}
            areAllShown={view.areAllGamesShown}
            onAllShownChange={showAllGames}
            onHighlight={highlightGame}
            onOpen={openPlayedGame}
          />
        </div>
      </Page>
    </>
  );
}

export function StatisticsScreen() {
  const {data: history} = useQuery(playHistoryQuery);
  const firstPlayedAt = history?.sessions[0]?.startedAt;

  if (history !== undefined && firstPlayedAt !== undefined) {
    return <Statistics history={history} firstPlayedAt={firstPlayedAt} />;
  }
  return <Page title={messages.statistics.title}>{history !== undefined && <NoHistory />}</Page>;
}
