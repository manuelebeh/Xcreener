import { createContext, useContext } from 'react';

const PortalContainerContext = createContext<HTMLElement | null>(null);

/**
 * Where menus and tooltips are mounted. A modal `<dialog>` covers the rest of the page, so what
 * opens from inside one has to be mounted in it.
 */
export const PortalContainerProvider = PortalContainerContext.Provider;

export function usePortalContainer(): HTMLElement | undefined {
  return useContext(PortalContainerContext) ?? undefined;
}
