"use client";

import Link from "next/link";
import { useState } from "react";

type CanvasTask = {
  id: string;
  title: string;
  status: string;
  priority: string;
  due: string | null;
};

export function CanvasWork({ tasks, projectId }: { tasks: CanvasTask[]; projectId: string }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = tasks.find((task) => task.id === selectedId);

  if (!tasks.length) return null;

  return (
    <section className="command-canvas-work" aria-label="Other open project work" onKeyDown={(event) => {
      if (event.key === "Escape" && selectedId) {
        event.preventDefault();
        document.getElementById(`canvas-task-trigger-${selectedId}`)?.focus();
        setSelectedId(null);
      }
    }}>
      <p className="text-xs text-muted-foreground">More work to consider</p>
      <ul className="mt-3 space-y-2">
        {tasks.map((task) => (
          <li key={task.id}>
            <button id={`canvas-task-trigger-${task.id}`} type="button" aria-pressed={task.id === selectedId} aria-expanded={task.id === selectedId} aria-controls={task.id === selectedId ? `canvas-task-${task.id}` : undefined} onClick={() => setSelectedId(task.id === selectedId ? null : task.id)} className="command-work-item group w-full text-left">
              <span className="command-work-marker" aria-hidden="true" />
              <span className="min-w-0 [overflow-wrap:anywhere]"><span className="block text-sm font-medium">{task.title}</span><span className="mt-1 block text-xs text-muted-foreground">{task.status}{task.due ? ` · ${task.due}` : ""}</span></span>
              <span className="text-lg text-muted-foreground" aria-hidden="true">{task.id === selectedId ? "−" : "+"}</span>
            </button>
            {selected?.id === task.id && <div id={`canvas-task-${task.id}`} className="command-work-detail" aria-live="polite">
              <div className="min-w-0 [overflow-wrap:anywhere]"><p className="text-sm font-medium">{selected.title}</p><p className="mt-1 text-xs text-muted-foreground">{selected.status} · {selected.priority} priority · {selected.due ? `Due ${selected.due}` : "No due date"}</p></div>
              <Link href={`/app/projects/${projectId}`} className="shrink-0 text-sm text-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">Open project ↗</Link>
            </div>}
          </li>
        ))}
      </ul>
    </section>
  );
}
