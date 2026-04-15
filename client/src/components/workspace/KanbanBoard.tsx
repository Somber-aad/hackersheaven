'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus, Calendar, User, GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getSocket } from '@/lib/socket';
import { useAuthStore } from '@/lib/stores/authStore';
import { useTeamStore } from '@/lib/stores/teamStore';
import { format } from 'date-fns';
import { tasks as tasksApi } from '@/lib/api';
import type { Task } from '@/types';

type Status = 'backlog' | 'inprogress' | 'review' | 'done';

const COLUMNS: { id: Status; label: string; color: string; dotColor: string }[] = [
  { id: 'backlog', label: 'Backlog', color: 'text-[#8B8BA3]', dotColor: 'bg-[#5A5A72]' },
  { id: 'inprogress', label: 'In Progress', color: 'text-[#818CF8]', dotColor: 'bg-[#6366F1]' },
  { id: 'review', label: 'Review', color: 'text-amber-400', dotColor: 'bg-amber-400' },
  { id: 'done', label: 'Done', color: 'text-emerald-400', dotColor: 'bg-emerald-400' },
];

const PRIORITY_COLORS: Record<string, string> = {
  low: 'bg-[#5A5A72]',
  medium: 'bg-amber-400',
  high: 'bg-red-400',
};

export default function KanbanBoard() {
  const user = useAuthStore((s) => s.user);
  const team = useTeamStore((s) => s.team);
  const members = useTeamStore((s) => s.members);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [newTaskColumn, setNewTaskColumn] = useState<Status | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  );

  // Socket events
  useEffect(() => {
    const socket = getSocket();

    const handleTaskNew = (task: Task) => {
      setTasks((prev) => {
        if (prev.some((t) => t._id === task._id)) return prev;
        return [...prev, task];
      });
    };

    const handleTaskUpdated = (task: Task) => {
      setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
    };

    const handleTaskReordered = (task: Task) => {
      setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
    };

    socket.on('task:new', handleTaskNew);
    socket.on('task:updated', handleTaskUpdated);
    socket.on('task:reordered', handleTaskReordered);

    return () => {
      socket.off('task:new', handleTaskNew);
      socket.off('task:updated', handleTaskUpdated);
      socket.off('task:reordered', handleTaskReordered);
    };
  }, []);

  // Load tasks from API
  useEffect(() => {
    if (!team?._id) return;
    tasksApi.list(team._id)
      .then((res) => {
        if (res.data.tasks) setTasks(res.data.tasks);
      })
      .catch(console.error);
  }, [team?._id]);

  const getColumnTasks = useCallback(
    (status: Status) =>
      tasks
        .filter((t) => t.status === status)
        .sort((a, b) => a.order - b.order),
    [tasks]
  );

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find((t) => t._id === event.active.id);
    if (task) setActiveTask(task);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);
    if (!over) return;

    const taskId = active.id as string;
    const task = tasks.find((t) => t._id === taskId);
    if (!task) return;

    // Determine target column
    let newStatus: Status = task.status;
    let newOrder = task.order;
    
    const overTask = tasks.find((t) => t._id === over.id);
    if (overTask) {
      newStatus = overTask.status;
      // Fractional ordering ensures stable positioning when dropped on another task
      newOrder = overTask.order - 0.1; 
    } else if (COLUMNS.some((c) => c.id === over.id)) {
      newStatus = over.id as Status;
      const columnTasks = tasks.filter((t) => t.status === newStatus && t._id !== taskId);
      newOrder = columnTasks.length > 0 ? Math.max(...columnTasks.map(t => t.order)) + 1 : 0;
    }

    // Update locally
    setTasks((prev) =>
      prev.map((t) =>
        t._id === taskId ? { ...t, status: newStatus, order: newOrder } : t
      )
    );

    // Emit to server
    const socket = getSocket();
    socket.emit('task:reorder', { taskId, newStatus, newOrder });

    // Backup API call to ensure database persistence
    tasksApi.update(taskId, { status: newStatus, order: newOrder }).catch(console.error);
  };

  const createTask = (status: Status) => {
    if (!newTaskTitle.trim()) {
      setNewTaskColumn(null);
      return;
    }

    const socket = getSocket();
    socket.emit('task:create', {
      title: newTaskTitle.trim(),
      status,
      priority: 'medium',
    });

    // Backup API call to ensure database persistence
    tasksApi.create({
      title: newTaskTitle.trim(),
      status,
      priority: 'medium',
    }).catch(console.error);

    setNewTaskTitle('');
    setNewTaskColumn(null);
  };

  return (
    <div className="flex flex-col h-full bg-[#0A0A0F]">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#2A2A3A] bg-[#12121A]/80 backdrop-blur-sm">
        <h2 className="text-sm font-semibold text-[#F1F1F4]">Kanban Board</h2>
        <p className="text-xs text-[#5A5A72]">{tasks.length} tasks</p>
      </div>

      {/* Board */}
      <div className="flex-1 overflow-x-auto p-4">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 h-full min-w-max">
            {COLUMNS.map((col) => {
              const columnTasks = getColumnTasks(col.id);
              return (
                <div
                  key={col.id}
                  className="w-[280px] flex flex-col rounded-xl bg-[#12121A] border border-[#2A2A3A]"
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between px-3 py-2.5 border-b border-[#2A2A3A]">
                    <div className="flex items-center gap-2">
                      <div className={cn('w-2 h-2 rounded-full', col.dotColor)} />
                      <span className={cn('text-xs font-semibold', col.color)}>{col.label}</span>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#1A1A25] text-[#5A5A72]">
                      {columnTasks.length}
                    </span>
                  </div>

                  {/* Tasks */}
                  <div className="flex-1 overflow-y-auto p-2 space-y-2">
                    <SortableContext
                      items={columnTasks.map((t) => t._id)}
                      strategy={verticalListSortingStrategy}
                    >
                      {columnTasks.map((task) => (
                        <SortableTaskCard key={task._id} task={task} />
                      ))}
                    </SortableContext>

                    {/* New task input */}
                    {newTaskColumn === col.id ? (
                      <div className="p-2">
                        <input
                          autoFocus
                          value={newTaskTitle}
                          onChange={(e) => setNewTaskTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') createTask(col.id);
                            if (e.key === 'Escape') setNewTaskColumn(null);
                          }}
                          onBlur={() => createTask(col.id)}
                          placeholder="Task title..."
                          className="w-full px-2.5 py-1.5 text-xs bg-[#16161F] border border-[#6366F1]/30 rounded-md text-[#F1F1F4] placeholder:text-[#5A5A72] outline-none"
                        />
                      </div>
                    ) : (
                      <button
                        onClick={() => setNewTaskColumn(col.id)}
                        className="flex items-center gap-1.5 w-full px-2.5 py-1.5 rounded-md text-[#5A5A72] hover:text-[#8B8BA3] hover:bg-[#1A1A25] transition-colors text-xs"
                      >
                        <Plus size={14} />
                        Add task
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Drag Overlay */}
          <DragOverlay>
            {activeTask && <TaskCard task={activeTask} isDragOverlay />}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
}

/* ---- Sortable Task Card ---- */

function SortableTaskCard({ task }: { task: Task }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task._id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TaskCard task={task} isDragging={isDragging} />
    </div>
  );
}

/* ---- Task Card ---- */

function TaskCard({
  task,
  isDragging = false,
  isDragOverlay = false,
}: {
  task: Task;
  isDragging?: boolean;
  isDragOverlay?: boolean;
}) {
  const completedSubtasks = task.subtasks?.filter((s) => s.completed).length || 0;
  const totalSubtasks = task.subtasks?.length || 0;
  const assignee = task.assignee;
  const assigneeName = typeof assignee === 'object' && assignee ? assignee.name : null;

  return (
    <div
      className={cn(
        'p-3 rounded-lg border transition-all cursor-grab',
        isDragging && 'opacity-30',
        isDragOverlay
          ? 'bg-[#1A1A25] border-[#6366F1]/50 shadow-2xl shadow-[#6366F1]/20 rotate-1'
          : 'bg-[#16161F] border-[#2A2A3A] hover:border-[#3A3A4A]'
      )}
    >
      {/* Tags */}
      {task.tags && task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {task.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#6366F1]/10 text-[#818CF8]"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Title */}
      <p className="text-xs font-medium text-[#F1F1F4] leading-snug">{task.title}</p>

      {/* Subtask progress */}
      {totalSubtasks > 0 && (
        <div className="mt-2">
          <div className="flex items-center justify-between mb-0.5">
            <span className="text-[9px] text-[#5A5A72]">
              {completedSubtasks}/{totalSubtasks}
            </span>
          </div>
          <div className="w-full h-1 rounded-full bg-[#2A2A3A] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#6366F1] transition-all"
              style={{ width: `${(completedSubtasks / totalSubtasks) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Footer: assignee + priority + due */}
      <div className="flex items-center justify-between mt-2.5">
        <div className="flex items-center gap-1.5">
          <div className={cn('w-1.5 h-1.5 rounded-full', PRIORITY_COLORS[task.priority])} />
          {assigneeName && (
            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-[#6366F1]/40 to-[#818CF8]/40 flex items-center justify-center text-[8px] text-white font-medium" title={assigneeName}>
              {assigneeName.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        {task.dueDate && (
          <span className="text-[9px] text-[#5A5A72] flex items-center gap-0.5">
            <Calendar size={9} />
            {format(new Date(task.dueDate), 'MMM d')}
          </span>
        )}
      </div>
    </div>
  );
}
