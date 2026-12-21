import {shell} from 'electron';
import type {WebBrowser} from '../../ports/web-browser';

export class ShellWebBrowser implements WebBrowser {
  // openExternal hands any scheme to the operating system, so only web pages get through.
  async open(url: string): Promise<void> {
    if (new URL(url).protocol !== 'https:') {
      throw new Error(`Refused to open ${url} outside https`);
    }
    await shell.openExternal(url);
  }
}
