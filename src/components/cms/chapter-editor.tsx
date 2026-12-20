"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useEditor, EditorContent, Extension } from "@tiptap/react";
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

/** Adds a `redacted` flag to paragraphs so explicit scenes can be hidden for readers. */
const Redaction = Extension.create({
  name: "redaction",
  addGlobalAttributes() {
    return [
      {
        types: ["paragraph"],
        attributes: {
          redacted: {
            default: null,
            parseHTML: (element) => (element.getAttribute("data-redacted") ? true : null),
            renderHTML: (attributes) =>
              attributes.redacted ? { "data-redacted": "true" } : {},
          },
        },
      },
    ];
  },
});

/** A saved photo has an id; a newly picked one has a file (uploaded on save). */
export type ChapterPhoto = { id?: string; url: string; file?: File };
const MAX_PHOTOS = 6;

export type ChapterStatusValue = "draft" | "scheduled" | "published" | "hidden";

export type ChapterEditorData = {
  title: string;
  slug: string;
  status: ChapterStatusValue;
  summary: string;
  songUrl: string;
  songLabel: string;
  photos: ChapterPhoto[];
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
    songUrl: string;
    songLabel: string;
    photos: ChapterPhoto[];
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
  const [songUrl, setSongUrl] = useState(data.songUrl);
  const [songLabel, setSongLabel] = useState(data.songLabel);
  const [photos, setPhotos] = useState<ChapterPhoto[]>(data.photos);
  const photoInput = useRef<HTMLInputElement>(null);
  function changePhotos(next: ChapterPhoto[]) {
    setPhotos(next);
    setSavedNote(null);
    markDirty(true);
  }
  const [slugEdited, setSlugEdited] = useState(mode === "edit");
  const [scheduleAt, setScheduleAt] = useState(() =>
    data.scheduledFor ? formatDateTimeLocalInput(data.scheduledFor) : "",
  );
  const [fieldErrors, setFieldErrors] = useState<ChapterDraftValidationErrors>({});
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const dirtyRef = useRef(false);
  function markDirty(value: boolean) {
    dirtyRef.current = value;
    setDirty(value);
  }

  // Warn before leaving with unsaved edits: tab close/reload, and any in-app link.
  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    function onClick(event: MouseEvent) {
      if (!dirtyRef.current || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as HTMLElement | null)?.closest("a[href]");
      if (!anchor || anchor.getAttribute("target") === "_blank") return;
      const href = anchor.getAttribute("href") ?? "";
      if (href.startsWith("#")) return;
      const ok = window.confirm(
        "You have unsaved changes in this chapter. Leave without saving?",
      );
      if (!ok) {
        event.preventDefault();
        event.stopPropagation();
      } else {
        dirtyRef.current = false;
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, []);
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
    extensions: [StarterKit.configure({ heading: false }), Redaction],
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
      markDirty(true);
    },
  });

  const isEmpty = editor?.isEmpty ?? data.blocks.length === 0;

  function onTitleChange(value: string) {
    setTitle(value);
    if (!slugEdited) setSlug(slugify(value));
    clearFieldError("title");
    if (!slugEdited) clearFieldError("slug");
    setSavedNote(null);
    markDirty(true);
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
    await onSave({ title, slug, summary, songUrl, songLabel, photos, blocks, wordCount });
    markDirty(false);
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
          <div className="cms-field cms-field-title">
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
          <details className="cms-meta-more" open={Boolean(fieldErrors.slug) || undefined}>
            <summary>Author&apos;s note, song &amp; link</summary>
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
                  markDirty(true);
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
                markDirty(true);
              }}
              placeholder="Private chapter note or short public context"
            />
          </div>
          <div className="cms-field">
            <label className="cms-label" htmlFor={`${baseId}-song`}>
              Listen with this chapter <span className="cms-optional">optional</span>
            </label>
            <input
              id={`${baseId}-song`}
              className="cms-input"
              value={songUrl}
              onChange={(event) => {
                setSongUrl(event.target.value);
                setSavedNote(null);
                markDirty(true);
              }}
              placeholder="Paste a Spotify or Apple Music link"
            />
            <input
              className="cms-input"
              aria-label="Song name and artist"
              value={songLabel}
              onChange={(event) => {
                setSongLabel(event.target.value);
                setSavedNote(null);
                markDirty(true);
              }}
              placeholder="Song name — Artist (shown if the link can't be embedded)"
            />
          </div>
          <div className="cms-field">
            <span className="cms-label">
              Photos <span className="cms-optional">optional · up to {MAX_PHOTOS}</span>
            </span>
            <p className="cms-hint">
              Journal pages, character art, anything. Readers see &ldquo;✦ See the photos&rdquo; and
              they stay hidden until clicked.
            </p>
            {photos.length > 0 ? (
              <ol className="cms-photo-strip">
                {photos.map((photo, index) => (
                  <li key={photo.id ?? photo.url} className="cms-photo-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.url} alt={`Photo ${index + 1}`} />
                    <div className="cms-photo-tools">
                      <button
                        type="button"
                        aria-label="Move earlier"
                        disabled={index === 0}
                        onClick={() => {
                          const next = [...photos];
                          [next[index - 1], next[index]] = [next[index], next[index - 1]];
                          changePhotos(next);
                        }}
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        aria-label="Remove photo"
                        onClick={() => changePhotos(photos.filter((_, i) => i !== index))}
                      >
                        ✕
                      </button>
                      <button
                        type="button"
                        aria-label="Move later"
                        disabled={index === photos.length - 1}
                        onClick={() => {
                          const next = [...photos];
                          [next[index + 1], next[index]] = [next[index], next[index + 1]];
                          changePhotos(next);
                        }}
                      >
                        →
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            ) : null}
            {photos.length < MAX_PHOTOS ? (
              <button type="button" className="cms-btn is-sm" onClick={() => photoInput.current?.click()}>
                {photos.length ? "Add more photos" : "Add photos"}
              </button>
            ) : (
              <p className="cms-hint">That&apos;s the limit of {MAX_PHOTOS}. Remove one to add another.</p>
            )}
            <input
              ref={photoInput}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []).slice(0, MAX_PHOTOS - photos.length);
                if (files.length) {
                  changePhotos([...photos, ...files.map((file) => ({ url: URL.createObjectURL(file), file }))]);
                }
                event.target.value = "";
              }}
            />
          </div>
          </details>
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
              <button
                type="button"
                className={`cms-tool cms-tool-redact${editor?.isActive("paragraph", { redacted: true }) ? " is-active" : ""}`}
                aria-label="Hide selected paragraphs from readers until clicked (explicit scene)"
                title="Redact: hide selected paragraphs until the reader clicks"
                aria-pressed={editor?.isActive("paragraph", { redacted: true }) ?? false}
                disabled={!editor}
                onClick={() => {
                  if (!editor) return;
                  const on = editor.isActive("paragraph", { redacted: true });
                  editor
                    .chain()
                    .focus()
                    .updateAttributes("paragraph", { redacted: on ? null : true })
                    .run();
                  markDirty(true);
                }}
              >
                ▇ Redact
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
          <span className={`cms-dirty${dirty ? " is-dirty" : ""}`} role="status">
            {dirty ? "Unsaved changes" : "All changes saved"}
          </span>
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
