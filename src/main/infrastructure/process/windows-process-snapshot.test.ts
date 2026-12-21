import koffi from 'koffi';
import {basename} from 'node:path';
import {describe, expect, it} from 'vitest';
import {processEntryType, WindowsProcessSnapshot} from './windows-process-snapshot';

// Microsoft documents PROCESSENTRY32W as 568 bytes on 64-bit Windows; a wrong layout would scramble every field.
const PROCESS_ENTRY_SIZE_ON_64_BIT_WINDOWS = 568;

describe('WindowsProcessSnapshot', () => {
  it('lays out PROCESSENTRY32W as Windows does', () => {
    expect(koffi.sizeof(processEntryType)).toBe(PROCESS_ENTRY_SIZE_ON_64_BIT_WINDOWS);
  });

  it.runIf(process.platform === 'win32')('finds the process running these tests', () => {
    const runningProcesses = new WindowsProcessSnapshot().list();

    expect(runningProcesses).toContainEqual({
      executableName: basename(process.execPath),
      executablePath: process.execPath,
    });
  });
});
