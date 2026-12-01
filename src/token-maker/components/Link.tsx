import type { AnchorHTMLAttributes } from 'react';
import { hrefFor, navigate } from '../hooks/useRoute';
import { isEmbedded } from '../../shell/messages';

/** An in-app link that changes page without reloading. Embedded in another site, it opens a new tab instead, so the editor stays put. */
export function Link({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  if (isEmbedded()) return <a href={hrefFor(href)} target="_blank" rel="noreferrer" onClick={onClick} {...rest} />;
  return (
    <a
      href={hrefFor(href)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate(href);
      }}
      {...rest}
    />
  );
}
