"use client";

import { useId, useMemo, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  blocksToTiptapDocument,
  countSerializedWords,
  serializeTiptapDocument,
  type SerializedChapterBlock,
} from "@/lib/chapter-serialization";
import {
  chapterDraftServerError,
  hasChapterDraftErrors,
  validateChapterDraft,
  type ChapterDraftValidationErrors,
} from "@/lib/chapter-draft-validation";
import { canUseStandardPublishingActions } from "@/lib/cms-rules";
import {
  formatDateTimeLocalInput,
  formatScheduledDateTime,
  localTimeZoneLabel,
} from "@/lib/format";
import { CmsStatus } from "./cms-status";
import {
  IconAlert,
  IconCheck,
  IconQuote,
  IconSceneBreak,
} from "./cms-icons";

export type ChapterStatusValue = "draft" | "scheduled" | "published" | "hidden";

export type ChapterEditorData = {
  title: string;
  slug: string;
  status: ChapterStatusValue;
  summary: string;
  scheduledFor?: string;
  publishedAt?: string;
  blocks: SerializedChapterBlock[];
};

type ChapterEditorProps = {
  mode: "create" | "edit";
  storySlug: string;
  data: ChapterEditorData;
  onSave?: (payload: {
    title: string;
    slug: string;
    summary: string;
    blocks: SerializedChapterBlock[];
    wordCount: number;
  }) => Promise<void> | void;
  onPublish?: () => Promise<void> | void;
  onSchedule?: (whenIso: string) => Promise<void> | void;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function ChapterEditor({
  mode,
  storySlug,
  data,
  onSave,
  onPublish,
  onSchedule,
}: ChapterEditorProps) {
  const baseId = useId();
  const [title, setTitle] = useState(data.title);
  const [slug, setSlug] = useState(data.slug);
  const [summary, setSummary] = useState(data.summary);
  const [slugEdited, setSlugEdited] = useState(mode === "edit");
  const [scheduleAt, setScheduleAt] = useState(() =>
    data.scheduledFor ? formatDateTimeLocalInput(data.scheduledFor) : "",
  );
  const [fieldErrors, setFieldErrors] = useState<ChapterDraftValidationErrors>({});
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [words, setWords] = useState(() => countSerializedWords(data.blocks));
  const canPublishOrSchedule = canUseStandardPublishingActions(data.status);
  const saveLabel = data.status === "published" ? "Save changes" : "Save draft";
  const timeZoneLabel = useMemo(() => localTimeZoneLabel(), []);
  const currentSchedule =
    data.status === "scheduled" && data.scheduledFor
      ? formatScheduledDateTime(data.scheduledFor)
      : undefined;
  const titleErrorId = `${baseId}-title-error`;
  const slugErrorId = `${baseId}-slug-error`;
  const contentErrorId = `${baseId}-content-error`;
  const saveErrorId = `${baseId}-save-error`;
  const scheduleErrorId = `${baseId}-schedule-error`;

  const initialDocument = useMemo(
    () => blocksToTiptapDocument(data.blocks),
    [data.blocks],
  );

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ heading: false })],
    content: initialDocument,
    editorProps: {
      attributes: {
        class: "ProseMirror-author",
        "aria-label": "Chapter text",
      },
    },
    onUpdate({ editor: currentEditor }) {
      setWords(countSerializedWords(serializeTiptapDocument(currentEditor.getJSON())));
      clearFieldError("content");
      setSavedNote(null);
    },
  });

  const isEmpty = editor?.isEmpty ?? data.blocks.length === 0;

  function onTitleChange(value: string) {
    setTitle(value);
    if (!slugEdited) setSlug(slugify(value));
    clearFieldError("title");
    if (!slugEdited) clearFieldError("slug");
    setSavedNote(null);
  }

  function clearFieldError(field: keyof ChapterDraftValidationErrors) {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function persistDraft(note?: string) {
    if (!onSave) {
      throw new Error("Save handler is unavailable.");
    }
    const blocks = serializeTiptapDocument(editor?.getJSON());
    const wordCount = countSerializedWords(blocks);
    const nextFieldErrors = validateChapterDraft({ title, slug, blocks });
    setFieldErrors(nextFieldErrors);
    if (hasChapterDraftErrors(nextFieldErrors)) {
      setSaveError(null);
      return false;
    }
    await onSave({ title, slug, summary, blocks, wordCount });
    setWords(wordCount);
    if (note) {
      setSavedNote(note);
    }
    return true;
  }

  function applyDraftError(error: unknown, target: "save" | "schedule") {
    const friendly = chapterDraftServerError(error);
    if (friendly.field) {
      setFieldErrors((current) => ({
        ...current,
        [friendly.field as keyof ChapterDraftValidationErrors]: friendly.message,
      }));
      setSaveError(null);
      if (target === "schedule") setScheduleError(null);
      return;
    }
    if (target === "schedule") {
      setScheduleError(friendly.message);
      return;
    }
    setSaveError(friendly.message);
  }

  async function handleSave() {
    setBusy(true);
    setSaveError(null);
    setSavedNote(null);
    try {
      await persistDraft("Saved.");
    } catch (error) {
      applyDraftError(error, "save");
    } finally {
      setBusy(false);
    }
  }

  async function handleSchedule() {
    if (!onSchedule) {
      setScheduleError("Save the draft before scheduling.");
      return;
    }
    if (!scheduleAt) {
      setScheduleError("Set a date and time to schedule.");
      return;
    }
    if (new Date(scheduleAt).getTime() <= Date.now()) {
      setScheduleError("Choose a time in the future.");
      return;
    }
    setScheduleError(null);
    setSavedNote(null);
    setBusy(true);
    try {
      const saved = await persistDraft();
      if (!saved) {
        return;
      }
      await onSchedule(new Date(scheduleAt).toISOString());
      setSavedNote("Saved and scheduled. The chapter stays private until that time.");
    } catch (error) {
      applyDraftError(error, "schedule");
    } finally {
      setBusy(false);
    }
  }

  async function handlePublish() {
    if (!onPublish) {
      setSaveError("Save the draft before publishing.");
      return;
    }
    setBusy(true);
    setSaveError(null);
    setSavedNote(null);
    try {
      const saved = await persistDraft();
      if (!saved) {
        return;
      }
      await onPublish();
      setSavedNote("Saved and published.");
    } catch (error) {
      applyDraftError(error, "save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cms-editor">
      <div className="cms-editor-main">
        <div className="cms-editor-meta">
          <div className="cms-field">
            <label className="cms-label" htmlFor={`${baseId}-title`}>
              Chapter title{" "}
              <span className="cms-required" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id={`${baseId}-title`}
              className={`cms-input${fieldErrors.title ? " is-error" : ""}`}
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="The Kitchen Light"
              aria-invalid={fieldErrors.title ? true : undefined}
              aria-describedby={fieldErrors.title ? titleErrorId : undefined}
            />
            {fieldErrors.title ? (
              <p id={titleErrorId} className="cms-error" role="alert">
                <IconAlert size={13} />
                {fieldErrors.title}
              </p>
            ) : null}
          </div>
          <div className="cms-field">
            <label className="cms-label" htmlFor={`${baseId}-slug`}>
              Slug{" "}
              <span className="cms-required" aria-hidden="true">
                *
              </span>
            </label>
            <div className={`cms-slug${fieldErrors.slug ? " is-error" : ""}`}>
              <span className="cms-slug-prefix">…/{storySlug}/</span>
              <input
                id={`${baseId}-slug`}
                value={slug}
                onChange={(e) => {
                  setSlugEdited(true);
                  setSlug(e.target.value);
                  clearFieldError("slug");
                }}
                placeholder="the-kitchen-light"
                spellCheck={false}
                aria-invalid={fieldErrors.slug ? true : undefined}
                aria-describedby={fieldErrors.slug ? slugErrorId : undefined}
              />
            </div>
            {fieldErrors.slug ? (
              <p id={slugErrorId} className="cms-error" role="alert">
                <IconAlert size={13} />
                {fieldErrors.slug}
              </p>
            ) : null}
          </div>
          <div className="cms-field">
            <label className="cms-label" htmlFor={`${baseId}-summary`}>
              Author&apos;s note <span className="cms-optional">optional</span>
            </label>
            <input
              id={`${baseId}-summary`}
              className="cms-input"
              value={summary}
              onChange={(event) => {
                setSummary(event.target.value);
                setSavedNote(null);
              }}
              placeholder="Private chapter note or short public context"
            />
          </div>
        </div>

        <div className="cms-editor-surface">
          <div className="cms-toolbar" role="toolbar" aria-label="Formatting">
            <div className="cms-tool-group">
              <button
                type="button"
                className={`cms-tool cms-tool-b${editor?.isActive("bold") ? " is-active" : ""}`}
                aria-label="Bold"
                aria-pressed={editor?.isActive("bold") ?? false}
                disabled={!editor}
                onClick={() => editor?.chain().focus().toggleBold().run()}
              >
                B
              </button>
              <button
                type="button"
                className={`cms-tool cms-tool-i${editor?.isActive("italic") ? " is-active" : ""}`}
                aria-label="Italic"
                aria-pressed={editor?.isActive("italic") ?? false}
                disabled={!editor}
                onClick={() => editor?.chain().focus().toggleItalic().run()}
              >
                I
              </button>
            </div>

            <span className="cms-tool-sep" aria-hidden="true" />

            <div className="cms-tool-group">
              <button
                type="button"
                className={`cms-tool${editor?.isActive("blockquote") ? " is-active" : ""}`}
                aria-label="Blockquote"
                aria-pressed={editor?.isActive("blockquote") ?? false}
                disabled={!editor}
                onClick={() => editor?.chain().focus().toggleBlockquote().run()}
              >
                <IconQuote />
              </button>
              <button
                type="button"
                className="cms-tool"
                aria-label="Insert scene break"
                disabled={!editor}
                onClick={() => editor?.chain().focus().setHorizontalRule().run()}
              >
                <IconSceneBreak />
              </button>
            </div>

            <div className="cms-toolbar-end">
              <span>{words.toLocaleString()} words</span>
              <button
                type="button"
                className="cms-btn is-sm"
                onClick={handleSave}
                disabled={!editor || busy}
              >
                <IconCheck />
                {saveLabel}
              </button>
            </div>
          </div>

          <div className="cms-prose-wrap">
            <EditorContent editor={editor} className="cms-prose" />
            {isEmpty ? (
              <p className="cms-prose-placeholder" aria-hidden="true">
                Begin the chapter. Paste freely; bold, italic, blockquotes, and
                scene breaks are kept.
              </p>
            ) : null}
          </div>
          {fieldErrors.content ? (
            <p id={contentErrorId} className="cms-error cms-editor-error" role="alert">
              <IconAlert size={13} />
              {fieldErrors.content}
            </p>
          ) : null}
        </div>
      </div>

      <aside className="cms-editor-side" aria-label="Publishing">
        <div className="cms-side-block">
          <span className="cms-side-label">Status</span>
          <CmsStatus status={data.status} />
        </div>

        <dl className="cms-side-block cms-side-stat-list">
          <div className="cms-side-stat">
            <dt>Words</dt>
            <dd>{words.toLocaleString()}</dd>
          </div>
          <div className="cms-side-stat">
            <dt>Chapter</dt>
            <dd>{mode === "create" ? "New" : "Editing"}</dd>
          </div>
        </dl>
        {saveError ? (
          <p id={saveErrorId} className="cms-error" role="alert">
            <IconAlert size={13} />
            {saveError}
          </p>
        ) : null}

        {!canPublishOrSchedule ? (
          <div className="cms-side-block">
            <p className="cms-hint">
              This chapter is already public. Saving updates the text and metadata
              without changing its publish time.
            </p>
            {savedNote ? (
              <p className="cms-form-status" role="status">
                {savedNote}
              </p>
            ) : null}
          </div>
        ) : onPublish || onSchedule ? (
          <>
            <div className="cms-side-block">
              <label className="cms-side-label" htmlFor={`${baseId}-schedule`}>
                Schedule for
              </label>
              {currentSchedule ? (
                <p className="cms-hint">Current schedule: {currentSchedule}</p>
              ) : null}
              <input
                id={`${baseId}-schedule`}
                type="datetime-local"
                className={`cms-input${scheduleError ? " is-error" : ""}`}
                value={scheduleAt}
                onChange={(e) => {
                  setScheduleAt(e.target.value);
                  setScheduleError(null);
                }}
                aria-invalid={scheduleError ? true : undefined}
                aria-describedby={scheduleError ? scheduleErrorId : undefined}
              />
              {scheduleError ? (
                <p id={scheduleErrorId} className="cms-error" role="alert">
                  <IconAlert size={13} />
                  {scheduleError}
                </p>
              ) : (
                <p className="cms-hint">
                  The current draft is saved before scheduling.
                </p>
              )}
              <p className="cms-hint">Times use {timeZoneLabel}.</p>
            </div>

            <div className="cms-side-actions">
              <button
                type="button"
                className="cms-btn is-primary"
                onClick={handlePublish}
                disabled={busy}
              >
                Publish now
              </button>
              <button type="button" className="cms-btn" onClick={handleSchedule} disabled={busy}>
                Schedule
              </button>
              {savedNote ? (
                <p className="cms-form-status" role="status">
                  {savedNote}
                </p>
              ) : null}
            </div>
          </>
        ) : (
          <div className="cms-side-block">
            <p className="cms-hint">Save the draft before publishing or scheduling.</p>
            {savedNote ? (
              <p className="cms-form-status" role="status">
                {savedNote}
              </p>
            ) : null}
          </div>
        )}
      </aside>
    </div>
  );
}
