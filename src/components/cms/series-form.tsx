"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { ChevronDown } from "@/components/icons";
import { IconAlert } from "./cms-icons";

export type SeriesStatusValue = "draft" | "published" | "hidden";

export type SeriesFormValues = {
  title: string;
  slug: string;
  summary: string;
  authorNote: string;
  status: SeriesStatusValue;
};

type SeriesFormProps = {
  mode: "create" | "edit";
  initial: SeriesFormValues;
  slugConflict?: boolean;
  onSubmit?: (values: SeriesFormValues) => Promise<void> | void;
};

const STATUS_OPTIONS: { value: SeriesStatusValue; label: string }[] = [
  { value: "draft", label: "Draft (private)" },
  { value: "published", label: "Published" },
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

export function SeriesForm({
  mode,
  initial,
  slugConflict = false,
  onSubmit,
}: SeriesFormProps) {
  const [values, setValues] = useState<SeriesFormValues>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof SeriesFormValues, string>>>({});
  const [slugEdited, setSlugEdited] = useState(mode === "edit");
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const baseId = useId();
  const titleErrorId = `${baseId}-title-error`;
  const slugErrorId = `${baseId}-slug-error`;
  const slugHintId = `${baseId}-slug-hint`;
  const submitErrorId = `${baseId}-submit-error`;

  function update<K extends keyof SeriesFormValues>(key: K, value: SeriesFormValues[K]) {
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Partial<Record<keyof SeriesFormValues, string>> = {};
    if (!values.title.trim()) nextErrors.title = "A title is required.";
    if (!values.slug.trim()) nextErrors.slug = "A slug is required.";
    else if (values.slug !== slugify(values.slug))
      nextErrors.slug = "Use lowercase letters, numbers, and hyphens only.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      await onSubmit?.(values);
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
        <legend className="cms-form-legend">Series details</legend>

        <div className="cms-field">
          <label className="cms-label" htmlFor={`${baseId}-title`}>
            Title <span className="cms-required" aria-hidden="true">*</span>
          </label>
          <input
            id={`${baseId}-title`}
            className={`cms-input${errors.title ? " is-error" : ""}`}
            value={values.title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="Weather in the House"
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
          <label className="cms-label" htmlFor={`${baseId}-slug`}>
            Slug <span className="cms-required" aria-hidden="true">*</span>
          </label>
          <div className={`cms-slug${slugError ? " is-error" : ""}`}>
            <span className="cms-slug-prefix">/series/</span>
            <input
              id={`${baseId}-slug`}
              value={values.slug}
              onChange={(e) => {
                setSlugEdited(true);
                update("slug", e.target.value);
              }}
              placeholder="weather-in-the-house"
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
            <p id={slugHintId} className="cms-hint">The public URL for this series.</p>
          )}
        </div>

        <div className="cms-field">
          <label className="cms-label" htmlFor={`${baseId}-summary`}>
            Summary <span className="cms-optional">optional</span>
          </label>
          <textarea
            id={`${baseId}-summary`}
            className="cms-textarea"
            value={values.summary}
            onChange={(e) => update("summary", e.target.value)}
            placeholder="What ties these stories together."
            rows={3}
          />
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
            placeholder="Your own words about the series."
            rows={5}
          />
          <p className="cms-hint">Shown as “From the author” under the summary, before the stories. Leave empty to hide it. A blank line starts a new paragraph.</p>
        </div>

        <div className="cms-field cms-field-compact">
          <label className="cms-label" htmlFor={`${baseId}-status`}>
            Status
          </label>
          <div className="cms-select">
            <select
              id={`${baseId}-status`}
              value={values.status}
              onChange={(e) => update("status", e.target.value as SeriesStatusValue)}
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
      </fieldset>

      <div className="cms-form-foot">
        <button type="submit" className="cms-btn is-primary" disabled={submitting}>
          {mode === "create" ? "Create series" : "Save changes"}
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
