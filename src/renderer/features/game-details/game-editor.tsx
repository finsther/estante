import {useState} from 'react';
import {Form, Heading, TooltipTrigger} from 'react-aria-components';
import {launchArgumentsSchema, type GameSummary} from '../../../shared/model/game';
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
  // Only what the user writes is kept, so data arriving meanwhile still reaches every other field.
  const [changes, setChanges] = useState<Partial<GameInformationDraft>>({});
  const draft = {...draftOf(game), ...changes};
  const [launchArguments, setLaunchArguments] = useState(game.launchArguments);
  const original = game.originalInformation;
  const hasName = draft.name.trim() !== '';
  const isReleaseYearValid = hasValidReleaseYear(draft);
  const canSaveLaunchArguments =
    launchArguments === null || launchArgumentsSchema.safeParse(launchArguments).success;

  function change(newChanges: Partial<GameInformationDraft>): void {
    setChanges({...changes, ...newChanges});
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
          isDisabled={
            !hasName ||
            !isReleaseYearValid ||
            !canSaveLaunchArguments ||
            editGameInformation.isPending
          }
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
              {
                gameId: game.id,
                information: informationFrom(draft, original),
                ...(launchArguments !== null && {launchArguments}),
              },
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
                setChanges(draftOf(original));
              }}
            >
              {editorMessages.restore(game.metadata?.provider)}
            </Button>
          </div>
          {/* Below the button because no provider knows them, so there is no original to restore. */}
          {launchArguments !== null && (
            <TextField
              label={editorMessages.launchArguments}
              description={editorMessages.launchArgumentsHelp}
              errorMessage={
                canSaveLaunchArguments ? undefined : editorMessages.launchArgumentsTooLong
              }
              isMonospaced
              spellCheck="false"
              value={launchArguments}
              onChange={setLaunchArguments}
            />
          )}
        </Form>
      </div>
    </>
  );
}
