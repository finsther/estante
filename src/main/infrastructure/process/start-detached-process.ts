import {shell} from 'electron';
import log from 'electron-log/main';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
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

function hasErrorCode(error: unknown, code: string): boolean {
  return error instanceof Error && 'code' in error && error.code === code;
}

// The shell opens the executable like a double click in File Explorer, so Windows can ask for permission.
async function startThroughShell(executablePath: string): Promise<StartResult> {
  const errorMessage = await shell.openPath(executablePath);
  if (errorMessage !== '') {
    log.warn(`Could not launch ${executablePath} through the shell: ${errorMessage}`);
    return failure('launchFailed');
  }
  return success(undefined);
}

export async function startDetachedProcess(
  {executablePath, workingFolderPath, commandLineArguments = ''}: ProcessStart,
  platform: NodeJS.Platform = process.platform,
): Promise<StartResult> {
  const hasArguments = commandLineArguments !== '';
  const startedProcess = spawn(executablePath, hasArguments ? [commandLineArguments] : [], {
    cwd: workingFolderPath,
    detached: true,
    stdio: 'ignore',
    // Verbatim arguments leave the program's own path unquoted too, so it brings its quotes.
    ...(hasArguments && {windowsVerbatimArguments: true, argv0: `"${executablePath}"`}),
  });
  try {
    await once(startedProcess, 'spawn');
  } catch (error) {
    // The shell takes no arguments, and without them the game would not be the same.
    if (
      platform === 'win32' &&
      !hasArguments &&
      hasErrorCode(error, ADMINISTRATOR_RIGHTS_REQUIRED)
    ) {
      return startThroughShell(executablePath);
    }
    log.warn(`Could not launch ${executablePath}`, error);
    return failure('launchFailed');
  }
  startedProcess.unref();
  return success(undefined);
}
