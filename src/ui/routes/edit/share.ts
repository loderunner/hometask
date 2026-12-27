const canceled = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError';

/** Params of `share`. */
export type ShareParams = {
  /** What to share: an address or a text. */
  shared: { url: string } | { text: string };
  /** Shown when it was copied, in browsers without a share menu. */
  copiedMessage: string;
  /** Shown when it could be neither shared nor copied. */
  failedMessage: string;
  /** Called with the message to show, if any. */
  onNotice: (message: string) => void;
};

/**
 * Shares something with the phone's share menu. Browsers without one copy it
 * instead. Browsers only allow it in response to a tap.
 */
export async function share({
  shared,
  copiedMessage,
  failedMessage,
  onNotice,
}: ShareParams): Promise<void> {
  try {
    if ('share' in navigator) {
      await navigator.share(shared);
    } else {
      await window.navigator.clipboard.writeText(
        'url' in shared ? shared.url : shared.text,
      );
      onNotice(copiedMessage);
    }
  } catch (error) {
    if (!canceled(error)) {
      onNotice(failedMessage);
    }
  }
}
