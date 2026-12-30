"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { CoverPlaceholder } from "@/components/cover-placeholder";
import { ChevronDown } from "@/components/icons";
import { IconAlert, IconInfo } from "./cms-icons";

export type StoryStatusValue = "draft" | "ongoing" | "completed" | "hidden";

export type StoryFormValues = {
  title: string;
  slug: string;
  subtitle: string;
  synopsis: string;
  authorNote: string;
  status: StoryStatusValue;
  seriesSlug: string;
  featured: boolean;
  oneShot: boolean;
  coverUrl?: string;
  removeCover?: boolean;
  visionUrl?: string;
  removeVision?: boolean;
  tagSlugs: string[];
  warningSlugs: string[];
};

type TagOption = { slug: string; label: string; note?: string };

type StoryMetadataFormProps = {
  mode: "create" | "edit";
  initial: StoryFormValues;
  seriesOptions: { slug: string; title: string }[];
  genreTags: TagOption[];
  tropeTags: TagOption[];
  warningTags: TagOption[];
  slugConflict?: boolean;
  onSubmit?: (
    values: StoryFormValues,
    coverFile?: File,
    visionFile?: File,
  ) => Promise<void> | void;
};

const STATUS_OPTIONS: { value: StoryStatusValue; label: string }[] = [
  { value: "draft", label: "Draft (private)" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
  { value: "hidden", label: "Hidden" },
];

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function StoryMetadataForm({
  mode,
  initial,
  seriesOptions,
  genreTags,
  tropeTags,
  warningTags,
  slugConflict = false,
  onSubmit,
}: StoryMetadataFormProps) {
  const [values, setValues] = useState<StoryFormValues>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof StoryFormValues, string>>>({});
  const [slugEdited, setSlugEdited] = useState(mode === "edit");
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [coverFile, setCoverFile] = useState<File | undefined>();
  const fileInput = useRef<HTMLInputElement>(null);
  const [visionFile, setVisionFile] = useState<File | undefined>();
  const visionInput = useRef<HTMLInputElement>(null);

  function pickVision(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setVisionFile(file);
    setValues((prev) => ({
      ...prev,
      visionUrl: URL.createObjectURL(file),
      removeVision: false,
    }));
    setSavedNote(null);
  }
  const baseId = useId();
  const titleErrorId = `${baseId}-title-error`;
  const slugErrorId = `${baseId}-slug-error`;
  const slugHintId = `${baseId}-slug-hint`;
  const synopsisErrorId = `${baseId}-synopsis-error`;
  const submitErrorId = `${baseId}-submit-error`;

  useEffect(() => {
    const coverUrl = values.coverUrl;
    return () => {
      if (coverUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(coverUrl);
      }
    };
  }, [values.coverUrl]);

  function update<K extends keyof StoryFormValues>(key: K, value: StoryFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setSavedNote(null);
  }

  function onTitleChange(title: string) {
    setValues((prev) => ({
      ...prev,
      title,
      slug: slugEdited ? prev.slug : slugify(title),
    }));
    setSavedNote(null);
  }

  function toggle(key: "tagSlugs" | "warningSlugs", slug: string) {
    setValues((prev) => {
      const set = new Set(prev[key]);
      if (set.has(slug)) set.delete(slug);
      else set.add(slug);
      return { ...prev, [key]: [...set] };
    });
    setSavedNote(null);
  }

  function pickCover(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setValues((prev) => ({
      ...prev,
      coverUrl: URL.createObjectURL(file),
      removeCover: false,
    }));
    setSavedNote(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Partial<Record<keyof StoryFormValues, string>> = {};
    if (!values.title.trim()) nextErrors.title = "A title is required.";
    if (!values.slug.trim()) nextErrors.slug = "A slug is required.";
    else if (values.slug !== slugify(values.slug))
      nextErrors.slug = "Use lowercase letters, numbers, and hyphens only.";
    if (!values.synopsis.trim()) nextErrors.synopsis = "A synopsis is required.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitError(null);
    setSubmitting(true);
    try {
      await onSubmit?.(values, coverFile, visionFile);
      setSavedNote("Saved.");
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Save failed.");
    } finally {
      setSubmitting(false);
    }
  }

  const slugError = errors.slug ?? (slugConflict ? "That slug is already in use. Try another." : undefined);

  return (
    <form className="cms-form" onSubmit={handleSubmit} noValidate>
      <fieldset className="cms-form-section">
        <legend className="cms-form-legend">Details</legend>

        <div className="cms-field">
          <label className="cms-label" htmlFor={`${baseId}-title`}>
            Title <span className="cms-required" aria-hidden="true">*</span>
          </label>
          <input
            id={`${baseId}-title`}
            className={`cms-input${errors.title ? " is-error" : ""}`}
            value={values.title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="All the Rooms Stay Cold"
            required
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={errors.title ? titleErrorId : undefined}
          />
          {errors.title ? (
            <p id={titleErrorId} className="cms-error" role="alert">
              <IconAlert size={13} />
              {errors.title}
            </p>
          ) : null}
        </div>

        <div className="cms-field">
          <label className="cms-label" htmlFor={`${baseId}-subtitle`}>
            Subtitle <span className="cms-optional">optional</span>
          </label>
          <input
            id={`${baseId}-subtitle`}
            className="cms-input"
            value={values.subtitle}
            onChange={(e) => update("subtitle", e.target.value)}
            placeholder="A house, a return, and what nobody says"
          />
        </div>

        <div className="cms-field">
          <label className="cms-label" htmlFor={`${baseId}-slug`}>
            Slug <span className="cms-required" aria-hidden="true">*</span>
          </label>
          <div className={`cms-slug${slugError ? " is-error" : ""}`}>
            <span className="cms-slug-prefix">/stories/</span>
            <input
              id={`${baseId}-slug`}
              value={values.slug}
              onChange={(e) => {
                setSlugEdited(true);
                update("slug", e.target.value);
              }}
              placeholder="all-the-rooms-stay-cold"
              spellCheck={false}
              aria-invalid={slugError ? true : undefined}
              aria-describedby={slugError ? slugErrorId : slugHintId}
            />
          </div>
          {slugError ? (
            <p id={slugErrorId} className="cms-error" role="alert">
              <IconAlert size={13} />
              {slugError}
            </p>
          ) : (
            <p id={slugHintId} className="cms-hint">
              The public URL. Changing it after publishing breaks existing links.
            </p>
          )}
        </div>

        <div className="cms-field">
          <label className="cms-label" htmlFor={`${baseId}-synopsis`}>
            Synopsis <span className="cms-required" aria-hidden="true">*</span>
          </label>
          <textarea
            id={`${baseId}-synopsis`}
            className={`cms-textarea${errors.synopsis ? " is-error" : ""}`}
            value={values.synopsis}
            onChange={(e) => update("synopsis", e.target.value)}
            placeholder="One or two sentences shown on the archive and story page."
            rows={3}
            aria-invalid={errors.synopsis ? true : undefined}
            aria-describedby={errors.synopsis ? synopsisErrorId : undefined}
          />
          {errors.synopsis ? (
            <p id={synopsisErrorId} className="cms-error" role="alert">
              <IconAlert size={13} />
              {errors.synopsis}
            </p>
          ) : null}
        </div>

        <div className="cms-field">
          <label className="cms-label" htmlFor={`${baseId}-author-note`}>
            Author&apos;s note <span className="cms-optional">optional</span>
          </label>
          <textarea
            id={`${baseId}-author-note`}
            className="cms-textarea"
            value={values.authorNote}
            onChange={(e) => update("authorNote", e.target.value)}
            placeholder="Your own words: the inspiration, the characters, whatever you want readers to know."
            rows={5}
          />
          <p className="cms-hint">Shown as “From the author” under the synopsis, before the chapters. Leave empty to hide it. A blank line starts a new paragraph.</p>
        </div>
      </fieldset>

      <fieldset className="cms-form-section">
        <legend className="cms-form-legend">Placement</legend>
        <div className="cms-field-grid">
          <div className="cms-field">
            <label className="cms-label" htmlFor={`${baseId}-series`}>
              Series <span className="cms-optional">optional</span>
            </label>
            <div className="cms-select">
              <select
                id={`${baseId}-series`}
                value={values.seriesSlug}
                onChange={(e) => update("seriesSlug", e.target.value)}
              >
                <option value="">Standalone (no series)</option>
                {seriesOptions.map((series) => (
                  <option key={series.slug} value={series.slug}>
                    {series.title}
                  </option>
                ))}
              </select>
              <ChevronDown className="cms-select-chevron" size={15} />
            </div>
          </div>

          <div className="cms-field">
            <label className="cms-label" htmlFor={`${baseId}-status`}>
              Status
            </label>
            <div className="cms-select">
              <select
                id={`${baseId}-status`}
                value={values.status}
                onChange={(e) => update("status", e.target.value as StoryStatusValue)}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="cms-select-chevron" size={15} />
            </div>
          </div>
        </div>

        <label className="cms-switch">
          <input
            type="checkbox"
            checked={values.featured}
            onChange={(e) => update("featured", e.target.checked)}
          />
          <span className="cms-switch-track" aria-hidden="true" />
          <span className="cms-switch-text">
            <b>Feature on the homepage</b>
            <span>Featured stories appear above the latest updates.</span>
          </span>
        </label>

        <label className="cms-switch">
          <input
            type="checkbox"
            checked={values.oneShot}
            onChange={(e) => update("oneShot", e.target.checked)}
          />
          <span className="cms-switch-track" aria-hidden="true" />
          <span className="cms-switch-text">
            <b>One-shot</b>
            <span>
              The story opens straight to its text, with no chapter list. If you add a second
              chapter, the list comes back.
            </span>
          </span>
        </label>
      </fieldset>

      <fieldset className="cms-form-section">
        <legend className="cms-form-legend">Cover</legend>
        <div className="cms-cover">
          <div className="cms-cover-preview">
            <CoverPlaceholder
              title={values.title || "Untitled story"}
              seed={values.slug || "untitled"}
              coverUrl={values.coverUrl}
            />
          </div>
          <div className="cms-cover-body">
            <p className="cms-hint">
              Upload cover art (3:4 works best, common for Canva exports). With no
              cover, the archive shows the folded-page placeholder.
            </p>
            <div className="cms-cover-controls">
              <button
                type="button"
                className="cms-btn is-sm"
                onClick={() => fileInput.current?.click()}
              >
                {values.coverUrl ? "Replace cover" : "Upload cover"}
              </button>
              {values.coverUrl ? (
                <button
                  type="button"
                  className="cms-btn is-ghost is-danger is-sm"
                  onClick={() => {
                    setCoverFile(undefined);
                    setValues((prev) => ({
                      ...prev,
                      coverUrl: undefined,
                      removeCover: true,
                    }));
                    setSavedNote(null);
                  }}
                >
                  Remove cover
                </button>
              ) : null}
            </div>
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              hidden
              onChange={pickCover}
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="cms-form-section">
        <legend className="cms-form-legend">Author&apos;s vision (character art)</legend>
        <div className="cms-cover">
          <div className="cms-cover-preview cms-vision-preview">
            {values.visionUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={values.visionUrl} alt="Author's vision of the characters" />
            ) : (
              <span className="cms-hint">No image yet</span>
            )}
          </div>
          <div className="cms-cover-body">
            <p className="cms-hint">
              Optional. Readers see a small &ldquo;Author&apos;s vision of the characters&rdquo;
              line on the story page and the image only opens when they click it. It is never
              used as the cover.
            </p>
            <div className="cms-cover-controls">
              <button
                type="button"
                className="cms-btn is-sm"
                onClick={() => visionInput.current?.click()}
              >
                {values.visionUrl ? "Replace image" : "Upload image"}
              </button>
              {values.visionUrl ? (
                <button
                  type="button"
                  className="cms-btn is-ghost is-danger is-sm"
                  onClick={() => {
                    setVisionFile(undefined);
                    setValues((prev) => ({ ...prev, visionUrl: undefined, removeVision: true }));
                    setSavedNote(null);
                  }}
                >
                  Remove image
                </button>
              ) : null}
            </div>
            <input ref={visionInput} type="file" accept="image/*" hidden onChange={pickVision} />
          </div>
        </div>
      </fieldset>

      <fieldset className="cms-form-section">
        <legend className="cms-form-legend">Tags</legend>
        <div className="cms-field">
          <label className="cms-label">Genres</label>
          <div className="cms-checks">
            {genreTags.map((tag) => (
              <label className="cms-check" key={tag.slug}>
                <input
                  type="checkbox"
                  checked={values.tagSlugs.includes(tag.slug)}
                  onChange={() => toggle("tagSlugs", tag.slug)}
                />
                <span className="cms-check-name">{tag.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="cms-field">
          <label className="cms-label">Tropes</label>
          <div className="cms-checks">
            {tropeTags.map((tag) => (
              <label className="cms-check" key={tag.slug}>
                <input
                  type="checkbox"
                  checked={values.tagSlugs.includes(tag.slug)}
                  onChange={() => toggle("tagSlugs", tag.slug)}
                />
                <span className="cms-check-name">{tag.label}</span>
              </label>
            ))}
          </div>
        </div>
      </fieldset>

      <fieldset className="cms-form-section">
        <legend className="cms-form-legend">Content warnings</legend>
        <div className="cms-callout is-warning">
          <IconInfo size={15} />
          <span>
            Warnings are informational. They show plainly on the story page so
            readers can choose what they read.
          </span>
        </div>
        <div className="cms-checks">
          {warningTags.map((tag) => (
            <label className="cms-check is-warning" key={tag.slug}>
              <input
                type="checkbox"
                checked={values.warningSlugs.includes(tag.slug)}
                onChange={() => toggle("warningSlugs", tag.slug)}
              />
              <span className="cms-check-name">{tag.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="cms-form-foot">
        <button type="submit" className="cms-btn is-primary" disabled={submitting}>
          {mode === "create" ? "Create story" : "Save changes"}
        </button>
        <Link href="/admin/stories" className="cms-btn is-ghost">
          Cancel
        </Link>
        {savedNote ? (
          <span className="cms-form-status cms-form-foot-spacer" role="status">
            {savedNote}
          </span>
        ) : null}
        {submitError ? (
          <span
            id={submitErrorId}
            className="cms-error cms-form-foot-spacer"
            role="alert"
          >
            {submitError}
          </span>
        ) : null}
      </div>
    </form>
  );
}
