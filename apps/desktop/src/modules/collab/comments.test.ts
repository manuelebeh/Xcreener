import type { CommentResponse } from '@xcreener/collab-core';
import { expect, it } from 'vitest';
import { numberComments } from './comments';

it('numbers comments from the oldest, whatever order they arrive in', () => {
  const comment = (id: string, createdAt: string) => ({ id, createdAt }) as CommentResponse;
  const numbered = numberComments([
    comment('new', '2027-01-01T14:11:00Z'),
    comment('old', '2027-01-01T14:08:00Z'),
  ]);
  expect(numbered.map(({ comment: { id }, number }) => [number, id])).toEqual([
    [1, 'old'],
    [2, 'new'],
  ]);
});
