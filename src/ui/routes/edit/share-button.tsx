import { ShareNetworkIcon } from '@phosphor-icons/react';

import { Button } from '@/ui/components/button';

const canceled = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError';

/** Props of `ShareButton`. */
export type ShareButtonProps = {
  /** Called with what happened, when the phone's share menu didn't show it. */
  onNotice: (message: string) => void;
};

/**
 * Shares the address of the checklist with the phone's share menu. Browsers
 * without one copy it instead.
 */
export function ShareButton({ onNotice }: ShareButtonProps) {
  const share = async () => {
    const url = new URL('/', window.location.href).href;
    try {
      if ('share' in navigator) {
        await navigator.share({ url });
      } else {
        await window.navigator.clipboard.writeText(url);
        onNotice('Lien de la liste copié');
      }
    } catch (error) {
      if (!canceled(error)) {
        onNotice(`Partage impossible. L’adresse : ${url}`);
      }
    }
  };

  return (
    <Button
      aria-label="Partager la liste"
      onClick={() => void share()}
      className="w-11 shrink-0 px-0"
    >
      <ShareNetworkIcon weight="bold" className="size-5.5" />
    </Button>
  );
}
