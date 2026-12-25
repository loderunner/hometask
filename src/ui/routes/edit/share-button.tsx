import { Button, type ButtonProps } from '@/ui/components/button';

const canceled = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError';

/** Props of `ShareButton`. */
export type ShareButtonProps = Omit<ButtonProps, 'onClick'> & {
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
 * instead.
 */
export function ShareButton({
  shared,
  copiedMessage,
  failedMessage,
  onNotice,
  ...props
}: ShareButtonProps) {
  const share = async () => {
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
  };

  return <Button {...props} onClick={() => void share()} />;
}
