"use client";

import { useState } from "react";
import Link from "next/link";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CmsStatus } from "./cms-status";
import { IconGrip } from "./cms-icons";
import type { CmsChapter } from "@/lib/cms-types";
import {
  formatDate,
  formatScheduledDateTime,
  formatWordCount,
} from "@/lib/format";

type SortableChaptersProps = {
  storySlug: string;
  chapters: CmsChapter[];
  onReorder?: (orderedIds: string[]) => Promise<void> | void;
};

function SortableRow({
  chapter,
  position,
  storySlug,
}: {
  chapter: CmsChapter;
  position: number;
  storySlug: string;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: chapter.id });

  const style = {
    transform: transform
      ? `translate3d(${transform.x}px, ${transform.y}px, 0)`
      : undefined,
    transition,
    zIndex: isDragging ? 2 : undefined,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`cms-sort-row${isDragging ? " is-dragging" : ""}`}
    >
      <button
        type="button"
        className="cms-drag-handle"
        aria-label={`Reorder ${chapter.title}`}
        {...attributes}
        {...listeners}
      >
        <IconGrip />
      </button>
      <span className="cms-sort-pos" aria-hidden="true">
        {position}
      </span>
      <div className="cms-sort-body">
        <Link
          className="cms-sort-title"
          href={`/admin/stories/${storySlug}/chapters/${chapter.slug}`}
        >
          {chapter.title}
        </Link>
        <div className="cms-sort-sub">
          <span>{formatWordCount(chapter.wordCount ?? 0)}</span>
          {chapter.status === "published" && chapter.publishedAt ? (
            <>
              <span className="meta-sep" aria-hidden="true">
                /
              </span>
              <span>Published {formatDate(chapter.publishedAt)}</span>
            </>
          ) : null}
          {chapter.status === "scheduled" && chapter.scheduledFor ? (
            <>
              <span className="meta-sep" aria-hidden="true">
                /
              </span>
              <span>Scheduled {formatScheduledDateTime(chapter.scheduledFor)}</span>
            </>
          ) : null}
        </div>
      </div>
      <CmsStatus status={chapter.status} cellLabel="Status" />
      <div className="cms-sort-actions">
        <Link
          className="cms-btn is-ghost is-sm"
          href={`/admin/stories/${storySlug}/chapters/${chapter.slug}`}
        >
          Edit
        </Link>
      </div>
    </li>
  );
}

export function SortableChapters({
  storySlug,
  chapters,
  onReorder,
}: SortableChaptersProps) {
  const [items, setItems] = useState(chapters);
  const [message, setMessage] = useState(
    "Drag a handle to reorder, or focus a handle and press space, then the arrow keys.",
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const next = arrayMove(items, oldIndex, newIndex);
    const previous = items;
    setItems(next);
    setMessage("Saving order...");
    try {
      await onReorder?.(next.map((item) => item.id));
      setMessage(
        "Order saved. Draft and scheduled chapters keep their place without becoming public.",
      );
    } catch (error) {
      setItems(previous);
      setMessage(error instanceof Error ? error.message : "Order save failed.");
    }
  }

  return (
    <div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={items.map((item) => item.id)}
          strategy={verticalListSortingStrategy}
        >
          <ol className="cms-sortable">
            {items.map((chapter, index) => (
              <SortableRow
                key={chapter.id}
                chapter={chapter}
                position={index + 1}
                storySlug={storySlug}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      <p className="cms-sort-hint" role="status">
        {message}
      </p>
    </div>
  );
}
