import {mkdir, mkdtemp, readFile, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {describe, expect, it, vi} from 'vitest';
import {startDetachedProcess} from './start-detached-process';

vi.mock('electron-log/main', () => ({default: {warn: vi.fn()}}));
vi.mock('electron', () => ({shell: {}}));

// Only Windows gives a program its arguments as a single line that the program itself splits.
describe.runIf(process.platform === 'win32')('startDetachedProcess', () => {
  it('gives the program its arguments with the quotes they came with', async () => {
    const folderPath = join(await mkdtemp(join(tmpdir(), 'estante-process-')), 'with spaces');
    await mkdir(folderPath);
    const scriptPath = join(folderPath, 'save arguments.cjs');
    const savedArgumentsPath = join(folderPath, 'arguments.json');
    await writeFile(
      scriptPath,
      "require('node:fs').writeFileSync('arguments.json', JSON.stringify(process.argv.slice(2)))",
    );

    await expect(
      startDetachedProcess({
        executablePath: process.execPath,
        workingFolderPath: folderPath,
        commandLineArguments: String.raw`"${scriptPath}" /command=runGame /path="D:\GOG\AI War 2"`,
      }),
    ).resolves.toEqual({ok: true, value: undefined});

    await vi.waitFor(
      async () => {
        expect(JSON.parse(await readFile(savedArgumentsPath, 'utf8'))).toEqual([
          '/command=runGame',
          String.raw`/path=D:\GOG\AI War 2`,
        ]);
      },
      {timeout: 4000},
    );
  });
});
