import type { ReactNode } from "react";
import type { PublicComment } from "@/lib/comments";
import { formatExactTimestamp } from "@/lib/format";
import {
  ChapterCommentForm,
  SeriesCommentForm,
  StoryCommentForm,
} from "./story-comment-form";

type StoryCommentsProps = {
  storySlug: string;
  comments: PublicComment[];
};

type SeriesCommentsProps = {
  seriesSlug: string;
  comments: PublicComment[];
};

type ChapterCommentsProps = {
  storySlug: string;
  chapterSlug: string;
  comments: PublicComment[];
};

type CommentThreadProps = {
  comments: PublicComment[];
  form: ReactNode;
};

export function StoryComments({ storySlug, comments }: StoryCommentsProps) {
  return (
    <CommentThread
      comments={comments}
      form={<StoryCommentForm storySlug={storySlug} />}
    />
  );
}

export function SeriesComments({ seriesSlug, comments }: SeriesCommentsProps) {
  return (
    <CommentThread
      comments={comments}
      form={<SeriesCommentForm seriesSlug={seriesSlug} />}
    />
  );
}

export function ChapterComments({
  storySlug,
  chapterSlug,
  comments,
}: ChapterCommentsProps) {
  return (
    <CommentThread
      comments={comments}
      form={
        <ChapterCommentForm storySlug={storySlug} chapterSlug={chapterSlug} />
      }
    />
  );
}

function CommentThread({ comments, form }: CommentThreadProps) {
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

        {form}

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
