import { numberComments } from '../comments';
import { useCollabStore } from '../store';
import { CommentNumber } from './CommentNumber';

/** Where each pinned comment points, over the preview. */
export function CommentPins() {
  const documentId = useCollabStore((s) => s.documentId);
  const comments = useCollabStore((s) => s.comments);

  if (!documentId) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
      {numberComments(comments).map(({ comment, number }) =>
        comment.anchor ? (
          <span
            key={comment.id}
            className="absolute -translate-y-full drop-shadow"
            style={{ left: `${comment.anchor.x * 100}%`, top: `${comment.anchor.y * 100}%` }}
          >
            <CommentNumber number={number} />
          </span>
        ) : null
      )}
    </div>
  );
}
