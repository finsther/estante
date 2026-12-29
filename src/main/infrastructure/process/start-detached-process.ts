import {shell} from 'electron';
import log from 'electron-log/main';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {failure, success, type Result} from '../../../shared/result';

// Windows answers EACCES when the executable asks for administrator rights.
const ADMINISTRATOR_RIGHTS_REQUIRED = 'EACCES';

export interface ProcessStart {
  readonly executablePath: string;
  readonly workingFolderPath: string;
  // Written as in a Windows shortcut, with its own quotes.
  readonly commandLineArguments?: string;
}

type StartResult = Result<undefined, 'launchFailed'>;

function errorCodeOf(error: unknown): unknown {
  return error instanceof Error && 'code' in error ? error.code : undefined;
}

// The shell opens a file like a double click in File Explorer, so Windows can ask for permission.
async function openThroughShell(path: string): Promise<StartResult> {
  const errorMessage = await shell.openPath(path);
  if (errorMessage !== '') {
    log.warn(`Could not open ${path} through the shell: ${errorMessage}`);
    return failure('launchFailed');
  }
  return success(undefined);
}

async function removeFolder(folderPath: string): Promise<void> {
  try {
    await rm(folderPath, {recursive: true, force: true});
  } catch (error) {
    log.warn(`Could not remove ${folderPath}: ${String(errorCodeOf(error))}`);
  }
}

// The shell opens a path without arguments, but a shortcut brings its own.
async function openThroughShortcut({
  executablePath,
  workingFolderPath,
  commandLineArguments,
}: Required<ProcessStart>): Promise<StartResult> {
  const temporaryFolderPath = await mkdtemp(join(tmpdir(), 'estante-shortcut-'));
  try {
    const shortcutPath = join(temporaryFolderPath, 'game.lnk');
    const isShortcutWritten = shell.writeShortcutLink(shortcutPath, {
      target: executablePath,
      args: commandLineArguments,
      cwd: workingFolderPath,
    });
    if (!isShortcutWritten) {
      log.warn(`Could not write a shortcut to ${executablePath}`);
      return failure('launchFailed');
    }
    return await openThroughShell(shortcutPath);
  } finally {
    // Electron waits for Windows to start the program, so nothing needs the shortcut anymore.
    await removeFolder(temporaryFolderPath);
  }
}

export async function startDetachedProcess(
  {executablePath, workingFolderPath, commandLineArguments = ''}: ProcessStart,
  platform: NodeJS.Platform = process.platform,
): Promise<StartResult> {
  const hasArguments = commandLineArguments !== '';
  try {
    const startedProcess = spawn(executablePath, hasArguments ? [commandLineArguments] : [], {
      cwd: workingFolderPath,
      detached: true,
      stdio: 'ignore',
      // Verbatim arguments leave the program's own path unquoted too, so it brings its quotes.
      ...(hasArguments && {windowsVerbatimArguments: true, argv0: `"${executablePath}"`}),
    });
    await once(startedProcess, 'spawn');
    startedProcess.unref();
    return success(undefined);
  } catch (error) {
    const errorCode = errorCodeOf(error);
    if (platform === 'win32' && errorCode === ADMINISTRATOR_RIGHTS_REQUIRED) {
      return hasArguments
        ? openThroughShortcut({executablePath, workingFolderPath, commandLineArguments})
        : openThroughShell(executablePath);
    }
    // The error itself carries the arguments, which may hold something private.
    log.warn(`Could not launch ${executablePath}: ${String(errorCode)}`);
    return failure('launchFailed');
  }
}
