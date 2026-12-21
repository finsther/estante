import {useQuery} from '@tanstack/react-query';
import {useEffect, useRef, useState} from 'react';
import {
  Button as AriaButton,
  Dialog,
  Heading,
  Input,
  Modal,
  ModalOverlay,
  RadioButton,
  RadioField,
  RadioGroup,
  SearchField,
} from 'react-aria-components';
import type {GameSummary, MetadataProviderId} from '../../../shared/model/game';
import {queryKeys} from '../../api/query-keys';
import {Button} from '../../components/button';
import {Icon} from '../../components/icon';
import {messages} from '../../messages';
import styles from './search-again-dialog.module.css';
import {useChooseProviderGame} from './use-choose-provider-game';

// Every search is a request to the provider, so it waits for typing to pause.
const SEARCH_DELAY_IN_MILLISECONDS = 400;

function useDebouncedValue<Value>(value: Value): Value {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedValue(value);
    }, SEARCH_DELAY_IN_MILLISECONDS);
    return () => {
      clearTimeout(timeout);
    };
  }, [value]);
  return debouncedValue;
}

interface SearchAgainProperties {
  game: GameSummary;
  provider: MetadataProviderId;
  onClose: () => void;
}

function SearchAgain({game, provider, onClose}: SearchAgainProperties) {
  const [query, setQuery] = useState(game.name);
  const [chosenGameId, setChosenGameId] = useState<string>();
  const searchedQuery = useDebouncedValue(query.trim());
  const inputReference = useRef<HTMLInputElement>(null);
  const chooseProviderGame = useChooseProviderGame();
  const candidates = useQuery({
    queryKey: queryKeys.providerGames(provider, searchedQuery),
    queryFn: () => window.estante.searchProviderGames({provider, query: searchedQuery}),
    enabled: searchedQuery !== '',
  });
  const currentGameId =
    game.metadata?.provider === provider ? game.metadata.providerGameId : undefined;
  const foundCandidates = candidates.data?.ok === true ? candidates.data.value : [];
  const selectedGameId =
    foundCandidates.find(candidate => candidate.providerGameId === chosenGameId)?.providerGameId ??
    foundCandidates[0]?.providerGameId;

  // The name is already filled in, so typing over it starts a new search.
  useEffect(() => {
    inputReference.current?.select();
  }, []);

  function searchState(): string | undefined {
    if (query.trim() === '') {
      return messages.searchAgain.typeName;
    }
    if (candidates.data === undefined || searchedQuery !== query.trim()) {
      return messages.searchAgain.searching(provider);
    }
    if (!candidates.data.ok) {
      return messages.searchAgain.errors[candidates.data.error.code](provider);
    }
    return foundCandidates.length === 0 ? messages.searchAgain.noCandidates(provider) : undefined;
  }
  const state = searchState();

  return (
    <>
      <Heading slot="title" level={2} className={styles.title}>
        {messages.searchAgain.title(provider)}
      </Heading>
      <p className={styles.description}>{messages.searchAgain.description}</p>
      <SearchField
        className={styles.searchField}
        aria-label={messages.searchAgain.gameName}
        value={query}
        onChange={setQuery}
      >
        <Icon name="search" />
        <Input ref={inputReference} className={styles.searchInput} autoFocus />
        <AriaButton className={styles.clearSearch} aria-label={messages.searchAgain.clear}>
          <Icon name="close" />
        </AriaButton>
      </SearchField>
      {state === undefined ? (
        <RadioGroup
          className={styles.candidates}
          aria-label={messages.searchAgain.candidates}
          value={selectedGameId ?? null}
          onChange={setChosenGameId}
        >
          {foundCandidates.map(candidate => {
            const details = messages.searchAgain.candidateDetails(
              candidate.releaseYear,
              candidate.genres,
            );
            return (
              <RadioField key={candidate.providerGameId} value={candidate.providerGameId}>
                <RadioButton className={styles.candidate}>
                  <span className={styles.radioMark} aria-hidden="true" />
                  <span className={styles.candidateText}>
                    <span className={styles.candidateName}>
                      <span className={styles.candidateNameText}>{candidate.name}</span>
                      {candidate.providerGameId === currentGameId && (
                        <>
                          {' '}
                          <span className={styles.currentBadge}>
                            {messages.searchAgain.current}
                          </span>
                        </>
                      )}
                    </span>
                    {details !== '' && (
                      <>
                        {' '}
                        <span className={styles.candidateDetails}>{details}</span>
                      </>
                    )}
                  </span>
                </RadioButton>
              </RadioField>
            );
          })}
        </RadioGroup>
      ) : (
        <p className={styles.searchState} role="status">
          {state}
        </p>
      )}
      <div className={styles.actions}>
        <Button variant="text" slot="close">
          {messages.searchAgain.cancel}
        </Button>
        <Button
          variant="filled"
          isDisabled={
            selectedGameId === undefined ||
            selectedGameId === currentGameId ||
            chooseProviderGame.isPending
          }
          onPress={() => {
            if (selectedGameId === undefined) {
              return;
            }
            chooseProviderGame.mutate(
              {game, provider, providerGameId: selectedGameId},
              {
                onSuccess: result => {
                  if (result.ok) {
                    onClose();
                  }
                },
              },
            );
          }}
        >
          {messages.searchAgain.useThisGame}
        </Button>
      </div>
    </>
  );
}

interface SearchAgainDialogProperties extends SearchAgainProperties {
  isOpen: boolean;
}

export function SearchAgainDialog({isOpen, onClose, ...searchAgain}: SearchAgainDialogProperties) {
  return (
    <ModalOverlay
      className={styles.overlay}
      isOpen={isOpen}
      isDismissable
      onOpenChange={shouldOpen => {
        if (!shouldOpen) {
          onClose();
        }
      }}
    >
      <Modal className={styles.modal}>
        <Dialog className={styles.dialog}>
          <SearchAgain {...searchAgain} onClose={onClose} />
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
