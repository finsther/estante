export interface ExecutableFile {
  readonly relativePath: string;
  readonly sizeInBytes: number;
}

const EXACT_NAME_SCORE = 3;
const CONTAINED_NAME_SCORE = 2;

const supportExecutableNames: readonly RegExp[] = [
  /^unins\d*$/,
  /^uninst$/,
  /uninstall/,
  /^setup$/,
  /[_-]setup$/,
  /^setup[_-]/,
  /redist/,
  /prereq/,
  /^dxsetup$/,
  /^dxwebsetup$/,
  /^directx/,
  /^dotnet/,
  /^ndp\d+/,
  /^oalinst$/,
  /^physx/,
  /crash/,
  /errorreport/,
  /bugreport/,
  /notification_helper/,
  /^quicksfv$/,
];

const supportFolderNames: readonly RegExp[] = [
  /redist/,
  /^directx$/,
  /^_*installers?$/,
  /^prerequisites?$/,
  /^support$/,
];

const buildSuffixes = /(win(32|64)|x(64|86)|shipping|dx1[12]|vulkan)/g;

function pathSegments(relativePath: string): string[] {
  return relativePath.toLowerCase().split(/[\\/]/);
}

function fileNameWithoutExtension(relativePath: string): string {
  const fileName = pathSegments(relativePath).at(-1) ?? '';
  return fileName.replace(/\.exe$/, '');
}

function isSupportExecutable(executable: ExecutableFile): boolean {
  const folderNames = pathSegments(executable.relativePath).slice(0, -1);
  const name = fileNameWithoutExtension(executable.relativePath);
  return (
    supportExecutableNames.some(pattern => pattern.test(name)) ||
    folderNames.some(folderName => supportFolderNames.some(pattern => pattern.test(folderName)))
  );
}

function lettersAndDigits(text: string): string {
  return text.toLowerCase().replaceAll(/[^\p{Letter}\p{Number}]/gu, '');
}

function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{Letter}\p{Number}]+/u)
    .filter(word => word.length > 1);
}

function nameSimilarity(executable: ExecutableFile, gameFolderName: string): number {
  const executableName = lettersAndDigits(
    fileNameWithoutExtension(executable.relativePath).replaceAll(buildSuffixes, ''),
  );
  const folderName = lettersAndDigits(gameFolderName);
  if (executableName === folderName) {
    return EXACT_NAME_SCORE;
  }
  if (
    executableName.length > 0 &&
    (folderName.includes(executableName) || executableName.includes(folderName))
  ) {
    return CONTAINED_NAME_SCORE;
  }
  const folderWords = wordsOf(gameFolderName);
  if (folderWords.length === 0) {
    return 0;
  }
  const matchingWordCount = folderWords.filter(word => executableName.includes(word)).length;
  return matchingWordCount / folderWords.length;
}

export function chooseMainExecutable<Executable extends ExecutableFile>(
  gameFolderName: string,
  executables: readonly Executable[],
): Executable | undefined {
  return executables
    .filter(executable => !isSupportExecutable(executable))
    .map(executable => ({executable, similarity: nameSimilarity(executable, gameFolderName)}))
    .toSorted(
      (first, second) =>
        second.similarity - first.similarity ||
        second.executable.sizeInBytes - first.executable.sizeInBytes,
    )
    .at(0)?.executable;
}
