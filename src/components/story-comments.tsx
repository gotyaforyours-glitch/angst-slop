import type { PublicComment } from "@/lib/comments";
import { formatExactTimestamp } from "@/lib/format";
import { StoryCommentForm } from "./story-comment-form";

type StoryCommentsProps = {
  storySlug: string;
  comments: PublicComment[];
};

export function StoryComments({ storySlug, comments }: StoryCommentsProps) {
  const count = comments.length;

  return (
    <section className="story-comments" aria-labelledby="comments-heading">
      <div className="comments-inner">
        <div className="section-head">
          <h2 className="section-title" id="comments-heading">
            Comments
          </h2>
          {count > 0 ? (
            <span className="section-aside">{count}</span>
          ) : null}
        </div>

        <StoryCommentForm storySlug={storySlug} />

        {count > 0 ? (
          <ol className="comment-list">
            {comments.map((comment) => (
              <li key={comment.id} className="comment-item">
                <p className="comment-body">{comment.body}</p>
                <p className="comment-meta">
                  <time dateTime={comment.createdAt}>
                    {formatExactTimestamp(comment.createdAt)}
                  </time>
                  {comment.editedAt ? (
                    <span className="comment-edited">edited</span>
                  ) : null}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="comment-empty">
            No comments yet. Yours would be the first.
          </p>
        )}
      </div>
    </section>
  );
}
