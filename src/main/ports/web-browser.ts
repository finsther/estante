export interface WebBrowser {
  open(url: string): Promise<void>;
}
