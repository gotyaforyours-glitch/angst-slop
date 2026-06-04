"use client";

import { useId, useState, type FormEvent } from "react";
import { IconAlert } from "./cms-icons";

export type SocialAccountFormValues = {
  platform: string;
  label: string;
  url: string;
  handle: string;
  visible: boolean;
  sortOrder: number;
};

type SocialAccountFormProps = {
  onSubmit?: (values: SocialAccountFormValues) => Promise<void> | void;
};

export function SocialAccountForm({ onSubmit }: SocialAccountFormProps) {
  const [values, setValues] = useState<SocialAccountFormValues>(() => ({
    platform: "",
    label: "",
    url: "",
    handle: "",
    visible: true,
    sortOrder: Date.now(),
  }));
  const [errors, setErrors] = useState<Partial<Record<keyof SocialAccountFormValues, string>>>({});
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const baseId = useId();

  function update<K extends keyof SocialAccountFormValues>(
    key: K,
    value: SocialAccountFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setSavedNote(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Partial<Record<keyof SocialAccountFormValues, string>> = {};
    if (!values.label.trim()) nextErrors.label = "A label is required.";
    if (!values.url.trim()) nextErrors.url = "A URL is required.";
    else {
      try {
        const url = new URL(values.url);
        if (url.protocol !== "https:" && url.protocol !== "http:") {
          nextErrors.url = "Use a full http or https URL.";
        }
      } catch {
        nextErrors.url = "Use a full http or https URL.";
      }
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      await onSubmit?.({
        ...values,
        platform: values.platform.trim() || values.label.trim(),
        label: values.label.trim(),
        url: values.url.trim(),
        handle: values.handle.trim(),
        sortOrder: values.sortOrder || Date.now(),
      });
      setValues({
        platform: "",
        label: "",
        url: "",
        handle: "",
        visible: true,
        sortOrder: Date.now(),
      });
      setSavedNote("Saved.");
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Save failed.");
    } finally {
      setSubmitting(false);
    }
  }

  const labelErrorId = `${baseId}-label-error`;
  const urlErrorId = `${baseId}-url-error`;
  const submitErrorId = `${baseId}-submit-error`;

  return (
    <form className="cms-form social-form" onSubmit={handleSubmit} noValidate>
      <fieldset className="cms-form-section">
        <legend className="cms-form-legend">New social account</legend>
        <div className="cms-field-grid">
          <div className="cms-field">
            <label className="cms-label" htmlFor={`${baseId}-label`}>
              Label <span className="cms-required" aria-hidden="true">*</span>
            </label>
            <input
              id={`${baseId}-label`}
              className={`cms-input${errors.label ? " is-error" : ""}`}
              value={values.label}
              onChange={(event) => update("label", event.target.value)}
              placeholder="Bluesky"
              aria-invalid={errors.label ? true : undefined}
              aria-describedby={errors.label ? labelErrorId : undefined}
            />
            {errors.label ? (
              <p id={labelErrorId} className="cms-error" role="alert">
                <IconAlert size={13} />
                {errors.label}
              </p>
            ) : null}
          </div>
          <div className="cms-field">
            <label className="cms-label" htmlFor={`${baseId}-platform`}>
              Platform <span className="cms-optional">optional</span>
            </label>
            <input
              id={`${baseId}-platform`}
              className="cms-input"
              value={values.platform}
              onChange={(event) => update("platform", event.target.value)}
              placeholder="Bluesky"
            />
          </div>
        </div>
        <div className="cms-field-grid">
          <div className="cms-field">
            <label className="cms-label" htmlFor={`${baseId}-url`}>
              URL <span className="cms-required" aria-hidden="true">*</span>
            </label>
            <input
              id={`${baseId}-url`}
              className={`cms-input${errors.url ? " is-error" : ""}`}
              value={values.url}
              onChange={(event) => update("url", event.target.value)}
              placeholder="https://..."
              aria-invalid={errors.url ? true : undefined}
              aria-describedby={errors.url ? urlErrorId : undefined}
            />
            {errors.url ? (
              <p id={urlErrorId} className="cms-error" role="alert">
                <IconAlert size={13} />
                {errors.url}
              </p>
            ) : null}
          </div>
          <div className="cms-field">
            <label className="cms-label" htmlFor={`${baseId}-handle`}>
              Handle <span className="cms-optional">optional</span>
            </label>
            <input
              id={`${baseId}-handle`}
              className="cms-input"
              value={values.handle}
              onChange={(event) => update("handle", event.target.value)}
              placeholder="@sorecandy"
            />
          </div>
        </div>
        <label className="cms-switch">
          <input
            type="checkbox"
            checked={values.visible}
            onChange={(event) => update("visible", event.target.checked)}
          />
          <span className="cms-switch-track" aria-hidden="true" />
          <span className="cms-switch-text">
            <b>Show in public footer</b>
            <span>Hidden accounts stay editable in the CMS.</span>
          </span>
        </label>
      </fieldset>
      <div className="cms-form-foot">
        <button type="submit" className="cms-btn is-primary" disabled={submitting}>
          Add social
        </button>
        {savedNote ? (
          <span className="cms-form-status cms-form-foot-spacer" role="status">
            {savedNote}
          </span>
        ) : null}
        {submitError ? (
          <span id={submitErrorId} className="cms-error cms-form-foot-spacer" role="alert">
            {submitError}
          </span>
        ) : null}
      </div>
    </form>
  );
}
