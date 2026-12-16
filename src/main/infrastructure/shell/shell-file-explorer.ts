import {shell} from 'electron';
import type {FileExplorer} from '../../ports/file-explorer';

export class ShellFileExplorer implements FileExplorer {
  showItem(path: string): void {
    shell.showItemInFolder(path);
  }
}
