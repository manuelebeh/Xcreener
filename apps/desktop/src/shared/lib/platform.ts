export const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.userAgent);

/** How the interface names the user's computer. */
export const THIS_DEVICE = isMac ? 'this Mac' : 'this device';

export const isWindows = typeof navigator !== 'undefined' && /windows/i.test(navigator.userAgent);
