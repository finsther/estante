import {useState} from 'react';
import {Form, Heading, TooltipTrigger} from 'react-aria-components';
import type {GameSummary} from '../../../shared/model/game';
import {GAME_NAME_MAXIMUM_LENGTH, hasEdits} from '../../../shared/model/game-information';
import {Button} from '../../components/button';
import {IconButton} from '../../components/icon-button';
import {PlainTooltip} from '../../components/plain-tooltip';
import {TextField} from '../../components/text-field';
import {messages} from '../../messages';
import {GameCover} from '../games/game-cover';
import styles from './game-details-dialog.module.css';
import {useGameDetailsStore} from './game-details-store';
import {
  draftOf,
  hasValidReleaseYear,
  informationFrom,
  type GameInformationDraft,
} from './game-information-draft';
import {GenreChips} from './genre-chips';
import {useEditGameInformation} from './use-edit-game-information';

const editorMessages = messages.gameEditor;
const FORM_ID = 'game-editor';

export function GameEditor({game}: {game: GameSummary}) {
  const stopEditing = useGameDetailsStore(state => state.stopEditing);
  const editGameInformation = useEditGameInformation();
  const [draft, setDraft] = useState(() => draftOf(game));
  const original = game.originalInformation;
  const hasName = draft.name.trim() !== '';
  const isReleaseYearValid = hasValidReleaseYear(draft);

  function change(changes: Partial<GameInformationDraft>): void {
    setDraft({...draft, ...changes});
  }

  return (
    <>
      <header className={styles.topBar}>
        <TooltipTrigger delay={500}>
          <IconButton
            variant="standard"
            iconName="close"
            aria-label={editorMessages.cancel}
            onPress={stopEditing}
          />
          <PlainTooltip placement="bottom">{editorMessages.cancel}</PlainTooltip>
        </TooltipTrigger>
        <Heading slot="title" level={2} className={styles.dialogTitle}>
          {editorMessages.title}
        </Heading>
        <Button
          variant="filled"
          type="submit"
          form={FORM_ID}
          isDisabled={!hasName || !isReleaseYearValid || editGameInformation.isPending}
        >
          {editorMessages.save}
        </Button>
      </header>
      <div className={styles.body}>
        <GameCover gameName={game.name} coverUrl={game.coverUrl} className={styles.cover} />
        <Form
          id={FORM_ID}
          className={styles.editor}
          validationBehavior="aria"
          onSubmit={event => {
            event.preventDefault();
            editGameInformation.mutate(
              {gameId: game.id, information: informationFrom(draft, original)},
              {
                onSuccess: result => {
                  if (result.ok) {
                    stopEditing();
                  }
                },
              },
            );
          }}
        >
          <TextField
            label={editorMessages.name}
            description={editorMessages.nameLength(draft.name.length)}
            errorMessage={hasName ? undefined : editorMessages.nameMissing}
            maxLength={GAME_NAME_MAXIMUM_LENGTH}
            autoFocus
            value={draft.name}
            onChange={name => {
              change({name});
            }}
          />
          <GenreChips
            originalGenres={original.genres}
            selectedGenres={draft.genres}
            onChange={genres => {
              change({genres});
            }}
          />
          <TextField
            label={messages.gameMetadata.releaseYear}
            errorMessage={isReleaseYearValid ? undefined : editorMessages.releaseYearInvalid}
            inputMode="numeric"
            value={draft.releaseYear}
            onChange={releaseYear => {
              change({releaseYear});
            }}
          />
          <TextField
            label={messages.gameMetadata.developers}
            description={editorMessages.developersHelp}
            value={draft.developers}
            onChange={developers => {
              change({developers});
            }}
          />
          <TextField
            label={editorMessages.description}
            isMultiline
            value={draft.description}
            onChange={description => {
              change({description});
            }}
          />
          <div className={styles.restore}>
            <Button
              variant="text"
              iconName="restore"
              isDisabled={!hasEdits(original, informationFrom(draft, original))}
              onPress={() => {
                setDraft(draftOf(original));
              }}
            >
              {editorMessages.restore(game.metadata?.provider)}
            </Button>
          </div>
        </Form>
      </div>
    </>
  );
}
