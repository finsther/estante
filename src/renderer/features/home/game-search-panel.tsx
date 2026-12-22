import {useNavigate} from '@tanstack/react-router';
import {Fragment, useEffect, useId, useRef, useState, type KeyboardEvent} from 'react';
import {Button as AriaButton, Heading, TooltipTrigger} from 'react-aria-components';
import type {GameSummary} from '../../../shared/model/game';
import {Button} from '../../components/button';
import {IconButton} from '../../components/icon-button';
import {PlainTooltip} from '../../components/plain-tooltip';
import {messages} from '../../messages';
import {GameThumbnail} from '../games/game-cover';
import {findMatch, searchableText} from '../games/searchable-text';
import {KeyboardKey} from '../../components/keyboard-key';
import styles from './game-search-panel.module.css';
import {closestGameName, gameDetailTexts, searchGames} from './game-search';

// Screen readers hear the result count once typing pauses, not after every letter.
const ANNOUNCEMENT_DELAY_IN_MILLISECONDS = 400;

export interface GameSearchActions {
  onOpenGame: (game: GameSummary) => void;
  onPlayGame: (game: GameSummary) => void;
  onShowGameDetails: (game: GameSummary) => void;
  onClose: () => void;
}

interface GameSearchPanelProperties extends GameSearchActions {
  games: readonly GameSummary[];
}

function HighlightedText({text, searchedText}: {text: string; searchedText: string}) {
  const match = findMatch(text, searchedText);
  if (match === undefined) {
    return text;
  }
  return (
    <>
      {text.slice(0, match.start)}
      <mark className={styles.match}>{text.slice(match.start, match.end)}</mark>
      {text.slice(match.end)}
    </>
  );
}

function KeyHint({keyName, action}: {keyName: string; action: string}) {
  return (
    <span className={styles.keyHint}>
      <KeyboardKey>{keyName}</KeyboardKey>
      {action}
    </span>
  );
}

function useResultAnnouncement(query: string, resultCount: number): string {
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (query.trim() === '') {
        setAnnouncement('');
      } else {
        setAnnouncement(
          resultCount === 0
            ? messages.homeSearch.noResultsAnnouncement
            : messages.homeSearch.resultCount(resultCount),
        );
      }
    }, ANNOUNCEMENT_DELAY_IN_MILLISECONDS);
    return () => {
      clearTimeout(timeout);
    };
  }, [query, resultCount]);
  return announcement;
}

export function GameSearchPanel({
  games,
  onOpenGame,
  onPlayGame,
  onShowGameDetails,
  onClose,
}: GameSearchPanelProperties) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputReference = useRef<HTMLInputElement>(null);
  const listReference = useRef<HTMLUListElement>(null);
  const listId = useId();
  const headingId = useId();
  const optionIdPrefix = useId();

  const results = searchGames(games, query);
  const searchedText = searchableText(query.trim());
  const hasQuery = searchedText !== '';
  const hasNoResults = hasQuery && results.length === 0;
  const suggestedName = hasNoResults ? closestGameName(games, query) : undefined;
  const activeGame = results[activeIndex];
  const announcement = useResultAnnouncement(query, results.length);

  useEffect(() => {
    listReference.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({block: 'nearest'});
  }, [activeIndex, query]);

  function search(newQuery: string) {
    setQuery(newQuery);
    setActiveIndex(0);
  }

  function moveSelection(event: KeyboardEvent<HTMLInputElement>, nextIndex: number) {
    event.preventDefault();
    setActiveIndex(nextIndex);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const lastIndex = results.length - 1;
    if (activeGame === undefined) {
      return;
    }
    switch (event.key) {
      case 'ArrowDown': {
        moveSelection(event, activeIndex === lastIndex ? 0 : activeIndex + 1);
        break;
      }
      case 'ArrowUp': {
        moveSelection(event, activeIndex === 0 ? lastIndex : activeIndex - 1);
        break;
      }
      case 'PageUp': {
        moveSelection(event, 0);
        break;
      }
      case 'PageDown': {
        moveSelection(event, lastIndex);
        break;
      }
      case 'Enter': {
        event.preventDefault();
        if (event.ctrlKey || event.metaKey) {
          onPlayGame(activeGame);
        } else if (event.shiftKey) {
          onShowGameDetails(activeGame);
        } else {
          onOpenGame(activeGame);
        }
        break;
      }
      default:
    }
  }

  return (
    <>
      <div className={styles.searchRow}>
        <IconButton
          variant="standard"
          iconName="arrow_back"
          aria-label={messages.homeSearch.close}
          onPress={onClose}
        />
        <input
          ref={inputReference}
          className={styles.input}
          type="text"
          role="combobox"
          aria-label={messages.homeSearch.open}
          aria-controls={listId}
          aria-expanded={results.length > 0}
          aria-autocomplete="list"
          aria-activedescendant={
            activeGame === undefined ? undefined : `${optionIdPrefix}-${String(activeGame.id)}`
          }
          placeholder={messages.homeSearch.placeholder}
          autoComplete="off"
          spellCheck={false}
          // The panel opens for typing, so the field takes focus instead of the close button.
          autoFocus
          value={query}
          onChange={event => {
            search(event.target.value);
          }}
          onKeyDown={handleKeyDown}
        />
        {query !== '' && (
          <TooltipTrigger delay={500}>
            <IconButton
              variant="standard"
              iconName="cleaning_services"
              aria-label={messages.homeSearch.clear}
              onPress={() => {
                search('');
                inputReference.current?.focus();
              }}
            />
            <PlainTooltip placement="bottom">{messages.homeSearch.clear}</PlainTooltip>
          </TooltipTrigger>
        )}
      </div>
      <div className={styles.body}>
        {!hasNoResults && (
          <Heading level={3} id={headingId} className={styles.heading}>
            {hasQuery
              ? messages.homeSearch.resultCount(results.length)
              : messages.homeSearch.recentHeading}
          </Heading>
        )}
        <ul
          ref={listReference}
          id={listId}
          role="listbox"
          aria-labelledby={headingId}
          className={styles.results}
          hidden={hasNoResults}
        >
          {results.map((game, index) => {
            const details = gameDetailTexts(game);
            return (
              // Keys reach the options through the search field, the focused combobox.
              <li
                key={game.id}
                id={`${optionIdPrefix}-${String(game.id)}`}
                role="option"
                aria-selected={index === activeIndex}
                className={styles.result}
                onPointerMove={() => {
                  setActiveIndex(index);
                }}
                onClick={() => {
                  onOpenGame(game);
                }}
              >
                <GameThumbnail coverUrl={game.coverUrl} className={styles.thumbnail} />
                <span className={styles.resultText}>
                  <span className={styles.resultName}>
                    <HighlightedText text={game.name} searchedText={searchedText} />
                  </span>
                  {details.length > 0 && (
                    <span className={styles.resultDetails}>
                      {details.map((detail, detailIndex) => (
                        <Fragment key={detail}>
                          {detailIndex > 0 && ' · '}
                          <HighlightedText text={detail} searchedText={searchedText} />
                        </Fragment>
                      ))}
                    </span>
                  )}
                </span>
                {/* Pointer shortcuts for Ctrl + Enter and Mayús + Enter, which keyboard users already have. */}
                <span className={styles.resultActions} aria-hidden="true">
                  <IconButton
                    variant="standard"
                    iconName="info"
                    aria-label={messages.games.details}
                    excludeFromTabOrder
                    onPress={() => {
                      onShowGameDetails(game);
                    }}
                  />
                  <IconButton
                    variant="filled"
                    iconName="play_arrow"
                    aria-label={messages.games.play}
                    excludeFromTabOrder
                    onPress={() => {
                      onPlayGame(game);
                    }}
                  />
                </span>
              </li>
            );
          })}
        </ul>
        {hasNoResults && (
          <div className={styles.noResults}>
            <p className={styles.noResultsText}>{messages.homeSearch.noResults(query.trim())}</p>
            {suggestedName !== undefined && (
              <p className={styles.suggestion}>
                {messages.homeSearch.didYouMeanBefore}
                <AriaButton
                  className={styles.suggestedName}
                  onPress={() => {
                    search(suggestedName);
                    inputReference.current?.focus();
                  }}
                >
                  {suggestedName}
                </AriaButton>
                {messages.homeSearch.didYouMeanAfter}
              </p>
            )}
            <div className={styles.noResultsActions}>
              <Button
                variant="text"
                iconName="video_library"
                onPress={() => {
                  onClose();
                  void navigate({to: '/library'});
                }}
              >
                {messages.home.seeWholeLibrary}
              </Button>
            </div>
          </div>
        )}
      </div>
      <p className={styles.keyHints}>
        {results.length > 0 && (
          <>
            <KeyHint
              keyName={messages.homeSearch.keys.enter}
              action={messages.homeSearch.keyActions.open}
            />
            <KeyHint
              keyName={messages.homeSearch.keys.controlEnter}
              action={messages.homeSearch.keyActions.play}
            />
            <KeyHint
              keyName={messages.homeSearch.keys.shiftEnter}
              action={messages.homeSearch.keyActions.details}
            />
          </>
        )}
        <KeyHint
          keyName={messages.homeSearch.keys.escape}
          action={messages.homeSearch.keyActions.close}
        />
      </p>
      <p className={styles.visuallyHidden} aria-live="polite">
        {announcement}
      </p>
    </>
  );
}
