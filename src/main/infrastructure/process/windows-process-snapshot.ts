import koffi from 'koffi';
import type {ProcessSnapshot, RunningProcess} from '../../ports/process-snapshot';

const TH32CS_SNAPPROCESS = 0x2;
const PROCESS_QUERY_LIMITED_INFORMATION = 0x1000;
const INVALID_HANDLE_VALUE = -1;
const NULL_HANDLE = 0;
const MAX_PATH = 260;
// Windows allows paths far longer than MAX_PATH once long paths are turned on.
const EXECUTABLE_PATH_CAPACITY = 32_768;
const BYTES_PER_UTF16_CODE_UNIT = 2;

// Field for field as Microsoft documents it in tlhelp32.h; the order and sizes must match.
export const processEntryType = koffi.struct('PROCESSENTRY32W', {
  dwSize: 'uint32_t',
  cntUsage: 'uint32_t',
  th32ProcessID: 'uint32_t',
  th32DefaultHeapID: 'uintptr_t',
  th32ModuleID: 'uint32_t',
  cntThreads: 'uint32_t',
  th32ParentProcessID: 'uint32_t',
  pcPriClassBase: 'int32_t',
  dwFlags: 'uint32_t',
  szExeFile: koffi.array('char16_t', MAX_PATH),
});

interface ProcessEntry {
  dwSize: number;
  th32ProcessID?: number;
  szExeFile?: string;
}

// Handles are declared as intptr so INVALID_HANDLE_VALUE reads as -1, and BOOL as the int it is.
interface Kernel32 {
  createToolhelp32Snapshot(flags: number, processId: number): number;
  process32First(snapshot: number, entry: ProcessEntry): number;
  process32Next(snapshot: number, entry: ProcessEntry): number;
  openProcess(desiredAccess: number, inheritHandle: number, processId: number): number;
  queryFullProcessImageName(
    process: number,
    flags: number,
    executablePath: Buffer,
    size: [number],
  ): number;
  closeHandle(handle: number): number;
}

function loadKernel32(): Kernel32 {
  const kernel32 = koffi.load('kernel32.dll');
  return {
    createToolhelp32Snapshot: kernel32.func(
      'intptr __stdcall CreateToolhelp32Snapshot(uint32_t flags, uint32_t processId)',
    ) as Kernel32['createToolhelp32Snapshot'],
    process32First: kernel32.func(
      'int __stdcall Process32FirstW(intptr snapshot, _Inout_ PROCESSENTRY32W *entry)',
    ) as Kernel32['process32First'],
    process32Next: kernel32.func(
      'int __stdcall Process32NextW(intptr snapshot, _Inout_ PROCESSENTRY32W *entry)',
    ) as Kernel32['process32Next'],
    openProcess: kernel32.func(
      'intptr __stdcall OpenProcess(uint32_t desiredAccess, int inheritHandle, uint32_t processId)',
    ) as Kernel32['openProcess'],
    queryFullProcessImageName: kernel32.func(
      'int __stdcall QueryFullProcessImageNameW(intptr process, uint32_t flags, _Out_ char16_t *executablePath, _Inout_ uint32_t *size)',
    ) as Kernel32['queryFullProcessImageName'],
    closeHandle: kernel32.func(
      'int __stdcall CloseHandle(intptr handle)',
    ) as Kernel32['closeHandle'],
  };
}

export class WindowsProcessSnapshot implements ProcessSnapshot {
  private readonly kernel32 = loadKernel32();
  private readonly executablePathBuffer = Buffer.alloc(
    EXECUTABLE_PATH_CAPACITY * BYTES_PER_UTF16_CODE_UNIT,
  );
  // Reading a path opens the process, so each one is read once and forgotten when the process ends.
  private executablePathsByProcess = new Map<string, string | undefined>();

  list(): RunningProcess[] {
    const runningProcesses = new Map<string, RunningProcess>();
    for (const {processId, executableName} of this.listProcessEntries()) {
      // A process id can be reused, so the name is part of what identifies it.
      const processKey = `${String(processId)}:${executableName}`;
      const executablePath = this.executablePathsByProcess.has(processKey)
        ? this.executablePathsByProcess.get(processKey)
        : this.readExecutablePath(processId);
      runningProcesses.set(processKey, {executableName, executablePath});
    }
    this.executablePathsByProcess = new Map(
      [...runningProcesses].map(([processKey, {executablePath}]) => [processKey, executablePath]),
    );
    return [...runningProcesses.values()];
  }

  private listProcessEntries(): {processId: number; executableName: string}[] {
    const snapshot = this.kernel32.createToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    if (snapshot === INVALID_HANDLE_VALUE) {
      throw new Error('Windows did not list the running processes');
    }
    try {
      const entries: {processId: number; executableName: string}[] = [];
      const entry: ProcessEntry = {dwSize: koffi.sizeof(processEntryType)};
      let hasEntry = this.kernel32.process32First(snapshot, entry) !== 0;
      while (hasEntry) {
        entries.push({processId: entry.th32ProcessID ?? 0, executableName: entry.szExeFile ?? ''});
        hasEntry = this.kernel32.process32Next(snapshot, entry) !== 0;
      }
      return entries;
    } finally {
      this.kernel32.closeHandle(snapshot);
    }
  }

  private readExecutablePath(processId: number): string | undefined {
    const process = this.kernel32.openProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, processId);
    if (process === NULL_HANDLE) {
      return undefined;
    }
    try {
      const size: [number] = [EXECUTABLE_PATH_CAPACITY];
      const wasRead =
        this.kernel32.queryFullProcessImageName(process, 0, this.executablePathBuffer, size) !== 0;
      return wasRead
        ? (koffi.decode(this.executablePathBuffer, 'char16_t', size[0]) as string)
        : undefined;
    } finally {
      this.kernel32.closeHandle(process);
    }
  }
}
