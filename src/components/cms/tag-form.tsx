"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { ChevronDown } from "@/components/icons";
import { IconAlert } from "./cms-icons";

export type TagKindValue = "genre" | "trope" | "warning";

export type TagFormValues = {
  kind: TagKindValue;
  name: string;
  slug: string;
  description: string;
  authorNote: string;
};

type TagFormProps = {
  mode: "create" | "edit";
  initial: TagFormValues;
  slugConflict?: boolean;
  onSubmit?: (values: TagFormValues) => Promise<void> | void;
};

const KIND_OPTIONS: { value: TagKindValue; label: string }[] = [
  { value: "genre", label: "Genre" },
  { value: "trope", label: "Trope" },
  { value: "warning", label: "Content warning" },
];

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function TagForm({ mode, initial, slugConflict = false, onSubmit }: TagFormProps) {
  const [values, setValues] = useState<TagFormValues>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof TagFormValues, string>>>({});
  const [slugEdited, setSlugEdited] = useState(mode === "edit");
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const baseId = useId();
  const nameErrorId = `${baseId}-name-error`;
  const slugErrorId = `${baseId}-slug-error`;
  const slugHintId = `${baseId}-slug-hint`;
  const submitErrorId = `${baseId}-submit-error`;

  function update<K extends keyof TagFormValues>(key: K, value: TagFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setSavedNote(null);
  }

  function onNameChange(name: string) {
    setValues((prev) => ({
      ...prev,
      name,
      slug: slugEdited ? prev.slug : slugify(name),
    }));
    setSavedNote(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Partial<Record<keyof TagFormValues, string>> = {};
    if (!values.name.trim()) nextErrors.name = "A name is required.";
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
  const isWarning = values.kind === "warning";

  return (
    <form className="cms-form" onSubmit={handleSubmit} noValidate>
      <fieldset className="cms-form-section">
        <legend className="cms-form-legend">Tag details</legend>

        <div className="cms-field-grid">
          <div className="cms-field">
            <label className="cms-label" htmlFor={`${baseId}-kind`}>
              Kind
            </label>
            <div className="cms-select">
              <select
                id={`${baseId}-kind`}
                value={values.kind}
                onChange={(e) => update("kind", e.target.value as TagKindValue)}
              >
                {KIND_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="cms-select-chevron" size={15} />
            </div>
          </div>

          <div className="cms-field">
            <label className="cms-label" htmlFor={`${baseId}-name`}>
              Name <span className="cms-required" aria-hidden="true">*</span>
            </label>
            <input
              id={`${baseId}-name`}
              className={`cms-input${errors.name ? " is-error" : ""}`}
              value={values.name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder={isWarning ? "Grief" : "Literary angst"}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? nameErrorId : undefined}
            />
            {errors.name ? (
              <p id={nameErrorId} className="cms-error" role="alert">
                <IconAlert size={13} />
                {errors.name}
              </p>
            ) : null}
          </div>
        </div>

        <div className="cms-field">
          <label className="cms-label" htmlFor={`${baseId}-slug`}>
            Slug <span className="cms-required" aria-hidden="true">*</span>
          </label>
          <div className={`cms-slug${slugError ? " is-error" : ""}`}>
            <span className="cms-slug-prefix">/tags/</span>
            <input
              id={`${baseId}-slug`}
              value={values.slug}
              onChange={(e) => {
                setSlugEdited(true);
                update("slug", e.target.value);
              }}
              placeholder="literary-angst"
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
            <p id={slugHintId} className="cms-hint">The public browse URL for this tag.</p>
          )}
        </div>

        <div className="cms-field">
          <label className="cms-label" htmlFor={`${baseId}-description`}>
            Description <span className="cms-optional">optional</span>
          </label>
          <input
            id={`${baseId}-description`}
            className="cms-input"
            value={values.description}
            onChange={(e) => update("description", e.target.value)}
            placeholder="A short line shown on the tag page."
          />
        </div>

        {isWarning ? (
          <div className="cms-field">
            <label className="cms-label" htmlFor={`${baseId}-note`}>
              Reader note <span className="cms-optional">optional</span>
            </label>
            <textarea
              id={`${baseId}-note`}
              className="cms-textarea"
              value={values.authorNote}
              onChange={(e) => update("authorNote", e.target.value)}
              placeholder="A plain, factual note about what this warning covers."
              rows={2}
            />
            <p className="cms-hint">
              Shown with the warning so readers know what to expect. Keep it
              factual, not dramatic.
            </p>
          </div>
        ) : null}
      </fieldset>

      <div className="cms-form-foot">
        <button type="submit" className="cms-btn is-primary" disabled={submitting}>
          {mode === "create" ? "Create tag" : "Save changes"}
        </button>
        <Link href="/admin/tags" className="cms-btn is-ghost">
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
