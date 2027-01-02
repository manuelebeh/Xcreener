import { Button } from '@xcreener/ui';
import { useState } from 'react';
import { createComment } from '../api';
import { numberComments } from '../comments';
import { useCollabStore } from '../store';
import { CommentNumber } from './CommentNumber';

export function CommentsPanel() {
  const documentId = useCollabStore((s) => s.documentId);
  const comments = useCollabStore((s) => s.comments);
  const commentMode = useCollabStore((s) => s.commentMode);
  const pendingAnchor = useCollabStore((s) => s.pendingAnchor);
  const setCommentMode = useCollabStore((s) => s.setCommentMode);
  const setPendingAnchor = useCollabStore((s) => s.setPendingAnchor);
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!documentId) {
    return null;
  }

  return (
    <section
      aria-label="Comments"
      className="flex min-h-0 flex-1 flex-col gap-3 px-4 py-4 text-[13px] text-foreground"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold">Comments</h3>
        <Button
          type="button"
          size="sm"
          variant={commentMode ? 'primary' : 'secondary'}
          className="text-[13px]"
          onClick={() => setCommentMode(!commentMode)}
        >
          {commentMode ? 'Cancel pin' : 'Pin a comment'}
        </Button>
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto">
        {comments.length === 0 ? (
          <li className="border-t border-border py-3 text-muted">
            No comments yet. Pin one on the capture or write below.
          </li>
        ) : null}
        {numberComments(comments).map(({ comment, number }) => (
          <li key={comment.id} className="flex gap-2 border-t border-border py-3">
            <CommentNumber number={number} />
            <div className="min-w-0 break-words">
              <p>
                <span className="font-bold">{comment.userEmail ?? 'Teammate'}</span>{' '}
                <time className="text-muted" dateTime={comment.createdAt}>
                  {new Date(comment.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </time>
              </p>
              <p className="whitespace-pre-wrap select-text">{comment.body}</p>
            </div>
          </li>
        ))}
      </ul>

      {pendingAnchor ? (
        <p className="text-muted">The comment will be pinned where you clicked.</p>
      ) : null}
      <textarea
        aria-label="Comment"
        className="sg-focus-ring h-[76px] w-full shrink-0 resize-none rounded-md border border-border bg-background p-3 placeholder:text-muted"
        placeholder="Write a comment. Use @ to mention someone."
        value={body}
        onChange={(event) => setBody(event.target.value)}
      />
      <Button
        type="button"
        size="sm"
        className="w-full text-[13px]"
        disabled={!body.trim() || submitting}
        onClick={() => {
          setSubmitting(true);
          setError(null);
          void createComment(documentId, {
            body: body.trim(),
            anchor: pendingAnchor,
          })
            .then(() => {
              setBody('');
              setPendingAnchor(null);
              setCommentMode(false);
            })
            .catch((commentError) => {
              setError(
                commentError instanceof Error ? commentError.message : 'Failed to post comment'
              );
            })
            .finally(() => setSubmitting(false));
        }}
      >
        Post comment
      </Button>

      {error ? (
        <p className="text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
