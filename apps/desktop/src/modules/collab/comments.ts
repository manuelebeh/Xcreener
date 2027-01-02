import type { CommentResponse } from '@xcreener/collab-core';

/** Oldest first, numbered: the panel and the pins on the canvas share the numbers. */
export function numberComments(comments: CommentResponse[]) {
  return [...comments]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((comment, index) => ({ comment, number: index + 1 }));
}
