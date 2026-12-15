export function isTrustedSender(
  senderUrl: string | undefined,
  developmentServerUrl: string | undefined,
): boolean {
  if (senderUrl === undefined || !URL.canParse(senderUrl)) {
    return false;
  }
  const sender = new URL(senderUrl);
  if (developmentServerUrl !== undefined) {
    return sender.origin === new URL(developmentServerUrl).origin;
  }
  return sender.protocol === 'file:';
}
