"use client";

import { useId, useState } from "react";
import type { CmsBulletinPost } from "@/lib/cms-types";
import { CmsTopbar } from "./cms-topbar";

type Values = { title: string; body: string; pinned: boolean; visible: boolean };
type SaveFn = (values: Values, id?: string) => Promise<void>;

function formatWhen(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function PostForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: Values;
  submitLabel: string;
  onSubmit: (values: Values) => Promise<void>;
  onCancel?: () => void;
}) {
  const baseId = useId();
  const [values, setValues] = useState<Values>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!values.body.trim()) {
      setError("Write something first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit(values);
      if (!onCancel) setValues({ title: "", body: "", pinned: false, visible: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Couldn't save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="cms-form cms-bulletin-form" onSubmit={submit} noValidate>
      <div className="cms-field">
        <label className="cms-label" htmlFor={`${baseId}-title`}>
          Title <span className="cms-optional">optional</span>
        </label>
        <input
          id={`${baseId}-title`}
          className="cms-input"
          value={values.title}
          onChange={(e) => setValues({ ...values, title: e.target.value })}
          placeholder="Leave empty for a quick note"
        />
      </div>
      <div className="cms-field">
        <label className="cms-label" htmlFor={`${baseId}-body`}>
          Note
        </label>
        <textarea
          id={`${baseId}-body`}
          className="cms-textarea"
          value={values.body}
          onChange={(e) => setValues({ ...values, body: e.target.value })}
          placeholder="The weather is scorching lately…"
          rows={6}
        />
        <p className="cms-hint">A blank line starts a new paragraph. *italics* and **bold** work.</p>
      </div>
      <div className="cms-bulletin-checks">
        <label className="cms-check">
          <input
            type="checkbox"
            checked={values.pinned}
            onChange={(e) => setValues({ ...values, pinned: e.target.checked })}
          />
          <span className="cms-check-name">Pin to the top</span>
        </label>
        <label className="cms-check">
          <input
            type="checkbox"
            checked={values.visible}
            onChange={(e) => setValues({ ...values, visible: e.target.checked })}
          />
          <span className="cms-check-name">Show on the site</span>
        </label>
      </div>
      <div className="cms-form-foot">
        <button type="submit" className="cms-btn is-primary" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </button>
        {onCancel ? (
          <button type="button" className="cms-btn is-ghost" onClick={onCancel}>
            Cancel
          </button>
        ) : null}
        {error ? (
          <span className="cms-error cms-form-foot-spacer" role="alert">
            {error}
          </span>
        ) : null}
      </div>
    </form>
  );
}

function PostRow({
  post,
  onSave,
  onDelete,
}: {
  post: CmsBulletinPost;
  onSave: SaveFn;
  onDelete: (id: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <li className="cms-bulletin-row is-editing">
        <PostForm
          initial={{ title: post.title, body: post.body, pinned: post.pinned, visible: post.visible }}
          submitLabel="Save note"
          onSubmit={async (values) => {
            await onSave(values, post.id);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }
  return (
    <li className="cms-bulletin-row">
      <div className="cms-bulletin-meta">
        <span>{formatWhen(post.createdAt)}</span>
        {post.pinned ? <span className="cms-bulletin-flag">📌 Pinned</span> : null}
        {!post.visible ? <span className="cms-bulletin-flag is-muted">Hidden</span> : null}
      </div>
      {post.title ? <p className="cms-bulletin-title">{post.title}</p> : null}
      <p className="cms-bulletin-body">{post.body}</p>
      <div className="cms-bulletin-actions">
        <button type="button" className="cms-btn is-sm" onClick={() => setEditing(true)}>
          Edit
        </button>
        <button
          type="button"
          className="cms-btn is-sm"
          onClick={() => onSave({ title: post.title, body: post.body, pinned: !post.pinned, visible: post.visible }, post.id)}
        >
          {post.pinned ? "Unpin" : "Pin"}
        </button>
        <button
          type="button"
          className="cms-btn is-sm"
          onClick={() => onSave({ title: post.title, body: post.body, pinned: post.pinned, visible: !post.visible }, post.id)}
        >
          {post.visible ? "Hide" : "Show"}
        </button>
        <button
          type="button"
          className="cms-btn is-sm is-danger"
          onClick={() => {
            if (window.confirm("Delete this note? There's no undo.")) void onDelete(post.id);
          }}
        >
          Delete
        </button>
      </div>
    </li>
  );
}

export function BulletinView({
  posts,
  onSave,
  onDelete,
}: {
  posts: CmsBulletinPost[];
  onSave: SaveFn;
  onDelete: (id: string) => Promise<void>;
}) {
  return (
    <div className="cms-content cms-content-narrow">
      <CmsTopbar title="Bulletin" />
      <p className="cms-hint">
        Quick notes for the home page: announcements, the thought of the day, a page from the diary.
        The pinned note (or the newest) shows first.
      </p>
      <section className="cms-section" aria-label="New note">
        <PostForm
          initial={{ title: "", body: "", pinned: false, visible: true }}
          submitLabel="Post note"
          onSubmit={(values) => onSave(values)}
        />
      </section>
      <section className="cms-section" aria-label="Notes">
        {posts.length === 0 ? (
          <p className="cms-hint">No notes yet.</p>
        ) : (
          <ul className="cms-bulletin-list">
            {posts.map((post) => (
              <PostRow key={post.id} post={post} onSave={onSave} onDelete={onDelete} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
