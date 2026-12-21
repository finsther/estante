export interface RunningProcess {
  readonly executableName: string;
  // Undefined when Windows does not let Estante read it, as with some anti-cheat processes.
  readonly executablePath: string | undefined;
}

export interface ProcessSnapshot {
  list(): RunningProcess[];
}
