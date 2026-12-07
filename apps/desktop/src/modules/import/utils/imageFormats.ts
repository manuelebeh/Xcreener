/** Extensions offered by the file picker and accepted on drag and drop. */
export const IMPORT_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'] as const;

export function isImportablePath(path: string): boolean {
  const extension = path.split('.').pop()?.toLowerCase() ?? '';
  return (IMPORT_EXTENSIONS as readonly string[]).includes(extension);
}

function startsWith(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  return signature.every((value, index) => bytes[offset + index] === value);
}

/** Detects the image type from its first bytes, ignoring file name and extension. */
export function sniffImageMime(bytes: Uint8Array): string | null {
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return 'image/png';
  }
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return 'image/jpeg';
  }
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return 'image/webp';
  }
  if (startsWith(bytes, [0x47, 0x49, 0x46, 0x38])) {
    return 'image/gif';
  }
  if (startsWith(bytes, [0x42, 0x4d])) {
    return 'image/bmp';
  }
  return null;
}
