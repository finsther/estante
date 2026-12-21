export interface LoginItem {
  isAvailable(): boolean;
  isOpenAtLogin(): boolean;
  setOpenAtLogin(openAtLogin: boolean): void;
}
