import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Hash,
  ListChecks,
  Plus,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useHub } from '../../context/HubContext';
import { PRODUCTIVITY_TRANSLATIONS } from '../../i18n/productivityTranslations';
import { pickText, PRIORITY_LABELS } from '../../i18n/translations';
import type { PlannerTask, TaskStatus } from '../../types/hub';
import { getTaskStatus } from '../../utils/productivity';

interface PlannerKanbanBoardProps {
  tasks: PlannerTask[];
}

const COLUMNS: TaskStatus[] = ['todo', 'in_progress', 'done'];

export function PlannerKanbanBoard({ tasks }: PlannerKanbanBoardProps) {
  const {
    locale,
    dict,
    moveTaskStatus,
    addTaskSubtask,
    toggleTaskSubtask,
    deleteTaskSubtask,
    addTaskTag,
    removeTaskTag,
    startFocusForTask,
    deleteTask,
  } = useHub();

  const prod = PRODUCTIVITY_TRANSLATIONS[locale];
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [subtaskDrafts, setSubtaskDrafts] = useState<Record<string, string>>({});
  const [tagDrafts, setTagDrafts] = useState<Record<string, string>>({});

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
      {COLUMNS.map((col, colIdx) => {
        const colTasks = tasks.filter((t) => getTaskStatus(t) === col);
        const isDropTarget = dragOverColumn === col && Boolean(draggingTaskId);

        return (
          <section
            key={col}
            aria-label={prod.kanban.columns[col]}
            onDragOver={(e) => {
              if (!draggingTaskId) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (dragOverColumn !== col) setDragOverColumn(col);
            }}
            onDragLeave={() => {
              if (dragOverColumn === col) setDragOverColumn(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              const id = draggingTaskId || e.dataTransfer.getData('text/plain');
              if (id) moveTaskStatus(id, col);
              setDraggingTaskId(null);
              setDragOverColumn(null);
            }}
            className={`rounded-xl border p-3.5 space-y-3 min-h-[260px] transition-colors ${
              isDropTarget
                ? 'border-[#2563EB] bg-[#EFF6FF]/60 dark:bg-[#1E293B]/60'
                : 'border-[#E2E6ED] dark:border-[#242C3D] bg-[#F7F9FC] dark:bg-[#0D1117]/60'
            }`}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E6ED] dark:border-[#242C3D]">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#0F172A] dark:text-[#F1F5F9]">
                {prod.kanban.columns[col]}
              </h3>
              <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                {colTasks.length}
              </span>
            </div>

            {colTasks.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-4 text-center">
                {prod.kanban.emptyColumn}
              </p>
            ) : (
              <div className="space-y-2.5">
                {colTasks.map((task) => {
                  const subtasks = task.subtasks ?? [];
                  const doneSubs = subtasks.filter((s) => s.completed).length;
                  const tags = task.tags ?? [];
                  const isExpanded = expandedTaskId === task.id;
                  const isDragging = draggingTaskId === task.id;
                  const priorityLabel = pickText(PRIORITY_LABELS[task.priority], locale);

                  return (
                    <article
                      key={task.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', task.id);
                        setDraggingTaskId(task.id);
                      }}
                      onDragEnd={() => {
                        setDraggingTaskId(null);
                        setDragOverColumn(null);
                      }}
                      className={`rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#161B22] p-3 space-y-2 transition-opacity ${
                        isDragging ? 'opacity-50' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div
                            className={`text-sm font-medium leading-snug break-words ${
                              col === 'done'
                                ? 'line-through text-[#64748B] dark:text-[#94A3B8]'
                                : 'text-[#0F172A] dark:text-[#F1F5F9]'
                            }`}
                          >
                            {task.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                            <span
                              className={
                                task.priority === 'high'
                                  ? 'text-[#DC2626] dark:text-[#F87171] font-semibold'
                                  : ''
                              }
                            >
                              {priorityLabel}
                            </span>
                            {task.dueDate && <span>· {task.dueDate}</span>}
                            {task.dueTime && <span>{task.dueTime}</span>}
                            {subtasks.length > 0 && (
                              <span>
                                · {doneSubs}/{subtasks.length}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          {colIdx > 0 && (
                            <button
                              type="button"
                              onClick={() => moveTaskStatus(task.id, COLUMNS[colIdx - 1])}
                              aria-label={`${prod.kanban.moveLeft}: ${task.title}`}
                              title={prod.kanban.moveLeft}
                              className="p-1 rounded text-[#64748B] hover:text-[#2563EB] dark:hover:text-[#60A5FA] cursor-pointer"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                          {colIdx < COLUMNS.length - 1 && (
                            <button
                              type="button"
                              onClick={() => moveTaskStatus(task.id, COLUMNS[colIdx + 1])}
                              aria-label={`${prod.kanban.moveRight}: ${task.title}`}
                              title={prod.kanban.moveRight}
                              className="p-1 rounded text-[#64748B] hover:text-[#2563EB] dark:hover:text-[#60A5FA] cursor-pointer"
                            >
                              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Tags inline */}
                      {tags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono text-[#2563EB] dark:text-[#60A5FA]">
                          {tags.map((tag) => (
                            <span key={tag} className="inline-flex items-center gap-0.5">
                              <span>#{tag}</span>
                              <button
                                type="button"
                                onClick={() => removeTaskTag(task.id, tag)}
                                aria-label={`Remove #${tag}`}
                                className="text-[#94A3B8] hover:text-[#DC2626] cursor-pointer"
                              >
                                <X className="w-2.5 h-2.5" aria-hidden="true" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Card Footer Actions */}
                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#E2E6ED]/70 dark:border-[#242C3D] text-[11px]">
                        <button
                          type="button"
                          onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                          className="inline-flex items-center gap-1 font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#2563EB] dark:hover:text-[#60A5FA] cursor-pointer"
                        >
                          <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {prod.kanban.subtasksLabel}
                            {subtasks.length > 0 ? ` (${doneSubs}/${subtasks.length})` : ''}
                          </span>
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startFocusForTask(task.id)}
                            aria-label={`${dict.organize.focusThisTask}: ${task.title}`}
                            className="p-1 rounded text-[#64748B] hover:text-[#2563EB] dark:hover:text-[#60A5FA] cursor-pointer"
                          >
                            <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteTask(task.id)}
                            aria-label={`${dict.common.delete}: ${task.title}`}
                            className="p-1 rounded text-[#64748B] hover:text-[#DC2626] dark:hover:text-[#F87171] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {/* Expanded Subtasks & Tag Input */}
                      {isExpanded && (
                        <div className="pt-2 border-t border-[#E2E6ED] dark:border-[#242C3D] space-y-2">
                          {subtasks.length > 0 && (
                            <ul className="space-y-1">
                              {subtasks.map((sub) => (
                                <li
                                  key={sub.id}
                                  className="flex items-center justify-between gap-1.5 text-xs"
                                >
                                  <button
                                    type="button"
                                    onClick={() => toggleTaskSubtask(task.id, sub.id)}
                                    className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                                  >
                                    {sub.completed ? (
                                      <CheckCircle2
                                        className="w-3.5 h-3.5 text-[#16A34A] shrink-0"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <Circle
                                        className="w-3.5 h-3.5 text-[#94A3B8] shrink-0"
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span
                                      className={`truncate ${
                                        sub.completed
                                          ? 'line-through text-[#64748B]'
                                          : 'text-[#0F172A] dark:text-[#F1F5F9]'
                                      }`}
                                    >
                                      {sub.title}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteTaskSubtask(task.id, sub.id)}
                                    aria-label={`${dict.common.delete}: ${sub.title}`}
                                    className="p-0.5 text-[#94A3B8] hover:text-[#DC2626] cursor-pointer"
                                  >
                                    <X className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}

                          {/* Add subtask inline */}
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const val = (subtaskDrafts[task.id] ?? '').trim();
                              if (!val) return;
                              addTaskSubtask(task.id, val);
                              setSubtaskDrafts((p) => ({ ...p, [task.id]: '' }));
                            }}
                            className="flex items-center gap-1"
                          >
                            <input
                              type="text"
                              value={subtaskDrafts[task.id] ?? ''}
                              onChange={(e) =>
                                setSubtaskDrafts((p) => ({ ...p, [task.id]: e.target.value }))
                              }
                              placeholder={prod.kanban.addSubtaskPlaceholder}
                              aria-label={prod.kanban.addSubtaskPlaceholder}
                              className="flex-1 min-w-0 px-2 h-7 rounded border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F7F9FC] dark:bg-[#0D1117] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                            />
                            <button
                              type="submit"
                              aria-label={prod.kanban.addSubtaskBtn}
                              className="px-2 h-7 rounded bg-[#2563EB] text-white text-xs cursor-pointer"
                            >
                              <Plus className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </form>

                          {/* Add tag inline */}
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const val = (tagDrafts[task.id] ?? '').trim();
                              if (!val) return;
                              addTaskTag(task.id, val);
                              setTagDrafts((p) => ({ ...p, [task.id]: '' }));
                            }}
                            className="flex items-center gap-1"
                          >
                            <Hash className="w-3 h-3 text-[#64748B] shrink-0" aria-hidden="true" />
                            <input
                              type="text"
                              value={tagDrafts[task.id] ?? ''}
                              onChange={(e) =>
                                setTagDrafts((p) => ({ ...p, [task.id]: e.target.value }))
                              }
                              placeholder={prod.kanban.addTagPlaceholder}
                              aria-label={prod.kanban.addTagPlaceholder}
                              className="flex-1 min-w-0 px-2 h-7 rounded border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F7F9FC] dark:bg-[#0D1117] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                            />
                            <button
                              type="submit"
                              className="px-2 h-7 rounded border border-[#E2E6ED] dark:border-[#242C3D] text-xs text-[#475569] dark:text-[#94A3B8] hover:border-[#2563EB] cursor-pointer"
                            >
                              {prod.kanban.addSubtaskBtn}
                            </button>
                          </form>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
