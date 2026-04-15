'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { PanelRightClose, PanelRightOpen, Layout, Plus, Pencil, Trash } from 'lucide-react';
import { useUIStore } from '@/lib/stores/uiStore';
import AIPanel from '@/components/workspace/AIPanel';
import { Button, Card, Badge } from '@/components/ui';
import { tasks as tasksApi } from '@/lib/api';
import { teams as teamsApi } from '@/lib/api';
import { getSocket } from '@/lib/socket';

type Column = { id: string; title: string };

interface Task {
  _id: string;
  title: string;
  status: string;
  order?: number;
}

const DEFAULT_COLUMNS: Column[] = [
  { id: 'backlog', title: 'To Do' },
  { id: 'inprogress', title: 'In Progress' },
  { id: 'done', title: 'Done' },
];

/* ── Sortable Item Component ── */
interface SortableTaskProps {
  task: Task;
  onEdit: (id: string, newTitle: string) => void;
  onDelete: (id: string) => void;
}

function SortableTask({ task, onEdit, onDelete }: SortableTaskProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task._id });
  const [isHovered, setIsHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleEditSave = () => {
     if (editTitle.trim() && editTitle !== task.title) {
         onEdit(task._id, editTitle.trim());
     } else {
         setEditTitle(task.title);
     }
     setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
     if (e.key === 'Enter') handleEditSave();
     if (e.key === 'Escape') {
         setEditTitle(task.title);
         setIsEditing(false);
     }
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <Card 
        interactive 
        style={{ padding: 12, marginBottom: 8, cursor: isDragging ? 'grabbing' : 'grab' }}
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
      >
        {isEditing ? (
           <input 
             value={editTitle} 
             onChange={e => setEditTitle(e.target.value)} 
             onKeyDown={handleKeyDown}
             onBlur={handleEditSave}
             autoFocus
             style={{ width: '100%', padding: '6px', fontSize: 13, border: '1px solid var(--border-subtle)', borderRadius: '4px', backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)', outline: 'none' }}
             onPointerDown={e => e.stopPropagation()}
           />
        ) : (
           <div style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
             <span style={{ flex: 1, paddingRight: 8, wordBreak: 'break-word' }}>{task.title}</span>
             
             {/* Action Buttons (visible on hover) */}
             <div 
               style={{ 
                 display: 'flex', 
                 gap: 4, 
                 opacity: isHovered ? 1 : 0, 
                 transition: 'opacity 0.2s' 
               }} 
               onPointerDown={e => e.stopPropagation()}
             >
               <button 
                 onClick={() => setIsEditing(true)} 
                 style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} 
                 title="Edit Task"
               >
                 <Pencil size={14} />
               </button>
               <button 
                 onClick={() => onDelete(task._id)} 
                 style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: 'var(--destructive)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} 
                 title="Delete Task"
               >
                 <Trash size={14} />
               </button>
             </div>
           </div>
        )}
      </Card>
    </div>
  );
}

function DroppableColumn({ id, children }: { id: string; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div 
      ref={setNodeRef} 
      style={{ 
        minHeight: 60, 
        flex: 1, 
        backgroundColor: isOver ? 'var(--bg-muted)' : 'transparent',
        borderRadius: '4px',
        transition: 'background-color 0.2s',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {children}
    </div>
  );
}

export default function KanbanPage() {
  const params = useParams();
  const teamId = params.teamId as string;
  const isAIPanelOpen = useUIStore((s) => s.isAIPanelOpen);
  const toggleAIPanel = useUIStore((s) => s.toggleAIPanel);
  
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [columns, setColumns] = useState<Column[]>(DEFAULT_COLUMNS);

  // Edit/Delete Column State
  const [hoveredColId, setHoveredColId] = useState<string | null>(null);
  const [editingColId, setEditingColId] = useState<string | null>(null);
  const [editColumnTitle, setEditColumnTitle] = useState('');

  // Add Column State
  const [addingColumn, setAddingColumn] = useState(false);
  const [newColumnTitle, setNewColumnTitle] = useState('');

  // Add Task State
  const [addingTaskCol, setAddingTaskCol] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  useEffect(() => {
    if (!teamId) return;

    // Load columns from team
    teamsApi.get(teamId)
      .then((res) => {
        const cols = res.data?.team?.kanbanColumns;
        if (Array.isArray(cols) && cols.length > 0) {
          setColumns(cols.map((c: { id: string; label: string }) => ({ id: c.id, title: c.label })));
        } else {
          setColumns(DEFAULT_COLUMNS);
        }
      })
      .catch(() => setColumns(DEFAULT_COLUMNS));

    // Load initial tasks
    tasksApi.list(teamId)
      .then((res) => setTasks(res.data.tasks))
      .catch((err) => console.error('Failed to load tasks:', err));

    const socket = getSocket();
    
    const handleTaskNew = (task: Task) => setTasks((prev) => [...prev, task]);
    const handleTaskUpdated = (updatedTask: Task) => setTasks((prev) => prev.map((t) => (t._id === updatedTask._id ? updatedTask : t)));
    const handleTaskReordered = (reorderedTask: Task) => setTasks((prev) => prev.map((t) => (t._id === reorderedTask._id ? reorderedTask : t)));
    const handleTaskDeleted = ({ taskId }: { taskId: string }) => setTasks((prev) => prev.filter((t) => t._id !== taskId));

    socket.on('task:new', handleTaskNew);
    socket.on('task:updated', handleTaskUpdated);
    socket.on('task:reordered', handleTaskReordered);
    socket.on('task:deleted', handleTaskDeleted);

    return () => {
      socket.off('task:new', handleTaskNew);
      socket.off('task:updated', handleTaskUpdated);
      socket.off('task:reordered', handleTaskReordered);
      socket.off('task:deleted', handleTaskDeleted);
    };
  }, [teamId]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const activeTask = tasks.find(t => t._id === activeId);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const onDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;
    
    const activeTaskObj = tasks.find(t => t._id === active.id);
    if (!activeTaskObj) return;

    const overId = over.id as string;
    const overTask = tasks.find(t => t._id === overId);
    
    let newStatus = activeTaskObj.status;
    let newOrder = activeTaskObj.order || 0;

    if (overTask) {
       newStatus = overTask.status;
       setTasks(items => {
         const oldIndex = items.findIndex(t => t._id === active.id);
         const newIndex = items.findIndex(t => t._id === over.id);
         let newItems;
         if (activeTaskObj.status !== overTask.status) {
             newItems = items.map(t => t._id === activeTaskObj._id ? { ...t, status: overTask.status } : t);
         } else {
             newItems = arrayMove(items, oldIndex, newIndex);
         }
         newOrder = newIndex;
         return newItems;
       });
    } else {
       const isCol = columns.find(c => c.id === overId);
       if (isCol) {
          newStatus = isCol.id;
          setTasks(items => items.map(t => t._id === activeTaskObj._id ? { ...t, status: isCol.id } : t));
       }
    }

    const socket = getSocket();
    if (socket && (newStatus !== activeTaskObj.status || newOrder !== activeTaskObj.order)) {
       socket.emit('task:reorder', { 
           taskId: activeTaskObj._id, 
           newStatus, 
           newOrder 
       });
    }
  };

  // Specific Task Logic Methods
  const handleEditTask = (taskId: string, newTitle: string) => {
     const socket = getSocket();
     if (socket) {
        socket.emit('task:update', { taskId, updates: { title: newTitle } });
     }
  };

  const handleDeleteTask = (taskId: string) => {
     const confirmed = window.confirm("Are you sure you want to delete this task?");
     if (!confirmed) return;
     const socket = getSocket();
     if (socket) {
        socket.emit('task:delete', { taskId });
     }
  };

  const handleAddTaskSubmit = (status: string) => {
    if (!newTaskTitle.trim()) {
      setAddingTaskCol(null);
      return;
    }
    const socket = getSocket();
    if (socket) {
       socket.emit('task:create', { title: newTaskTitle.trim(), status });
    }
    setNewTaskTitle('');
    setAddingTaskCol(null);
  };

  const handleAddColumnSubmit = async () => {
    const label = newColumnTitle.trim();
    if (!label) {
      setAddingColumn(false);
      setNewColumnTitle('');
      return;
    }

    try {
      const res = await teamsApi.addKanbanColumn(teamId, label);
      const cols = res.data?.kanbanColumns;
      if (Array.isArray(cols) && cols.length > 0) {
        setColumns(cols.map((c: { id: string; label: string }) => ({ id: c.id, title: c.label })));
      }
    } catch (err) {
      console.error('Failed to add column:', err);
    } finally {
      setAddingColumn(false);
      setNewColumnTitle('');
    }
  };

  const handleStartEditColumn = (col: Column) => {
    setEditingColId(col.id);
    setEditColumnTitle(col.title);
  };

  const handleCancelEditColumn = () => {
    setEditingColId(null);
    setEditColumnTitle('');
  };

  const handleSaveEditColumn = async (columnId: string) => {
    const label = editColumnTitle.trim();
    if (!label) {
      handleCancelEditColumn();
      return;
    }

    try {
      const res = await teamsApi.renameKanbanColumn(teamId, columnId, label);
      const cols = res.data?.kanbanColumns;
      if (Array.isArray(cols) && cols.length > 0) {
        setColumns(cols.map((c: { id: string; label: string }) => ({ id: c.id, title: c.label })));
      } else {
        setColumns((prev) => prev.map((c) => (c.id === columnId ? { ...c, title: label } : c)));
      }
    } catch (err) {
      console.error('Failed to rename column:', err);
    } finally {
      handleCancelEditColumn();
    }
  };

  const handleDeleteColumn = async (columnId: string) => {
    const col = columns.find((c) => c.id === columnId);
    const confirmed = window.confirm(
      `Delete area "${col?.title || 'Untitled'}"? Tasks in this area will be moved to another area.`
    );
    if (!confirmed) return;

    try {
      const res = await teamsApi.deleteKanbanColumn(teamId, columnId);
      const cols = res.data?.kanbanColumns;
      const fallbackColumnId = res.data?.fallbackColumnId;

      if (Array.isArray(cols) && cols.length > 0) {
        setColumns(cols.map((c: { id: string; label: string }) => ({ id: c.id, title: c.label })));
      } else {
        setColumns((prev) => prev.filter((c) => c.id !== columnId));
      }

      if (fallbackColumnId) {
        setTasks((prev) => prev.map((t) => (t.status === columnId ? { ...t, status: fallbackColumnId } : t)));
      }
    } catch (err) {
      console.error('Failed to delete column:', err);
    } finally {
      setHoveredColId(null);
      handleCancelEditColumn();
    }
  };

  return (
    <>
      {/* ═══ Main Content Panel ═══ */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, backgroundColor: 'var(--bg-base)' }}>
        {/* ── Top Bar ── */}
        <div style={{ height: 52, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layout size={14} style={{ color: 'var(--text-muted)' }} />
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>Task Board</span>
          </div>
          <div>
            <Button variant="ghost" size="sm" iconOnly onClick={toggleAIPanel} title={isAIPanelOpen ? 'Close AI panel' : 'Open AI panel'}>
              {isAIPanelOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
            </Button>
          </div>
        </div>

        {/* ── Board Area ── */}
        <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
          <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragEnd={onDragEnd}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: 24,
                alignItems: 'flex-start',
              }}
            >
              {columns.map((col) => {
                const columnTasks = tasks.filter((t) => t.status === col.id);
                return (
                  <div key={col.id} style={{ minWidth: 280, width: '100%', backgroundColor: 'var(--bg-surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', maxHeight: '100%' }}>
                    {/* Column Header */}
                    <div
                      style={{ padding: '16px 16px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
                      onPointerEnter={() => setHoveredColId(col.id)}
                      onPointerLeave={() => setHoveredColId((prev) => (prev === col.id ? null : prev))}
                    >
                      {editingColId === col.id ? (
                        <input
                          value={editColumnTitle}
                          onChange={(e) => setEditColumnTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEditColumn(col.id);
                            if (e.key === 'Escape') handleCancelEditColumn();
                          }}
                          onBlur={() => handleSaveEditColumn(col.id)}
                          autoFocus
                          style={{
                            flex: 1,
                            minWidth: 0,
                            padding: '6px 8px',
                            fontSize: 13,
                            border: '1px solid var(--border-subtle)',
                            borderRadius: 6,
                            backgroundColor: 'var(--bg-base)',
                            color: 'var(--text-primary)',
                            outline: 'none',
                          }}
                          onPointerDown={(e) => e.stopPropagation()}
                        />
                      ) : (
                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {col.title}
                        </span>
                      )}

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} onPointerDown={(e) => e.stopPropagation()}>
                        <Badge variant="default">{columnTasks.length}</Badge>
                        {editingColId !== col.id && (
                          <div
                            style={{
                              display: 'flex',
                              gap: 4,
                              opacity: hoveredColId === col.id ? 1 : 0,
                              transition: 'opacity 0.2s',
                            }}
                          >
                            <button
                              onClick={() => handleStartEditColumn(col)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                              title="Edit Area"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteColumn(col.id)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: 'var(--destructive)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                              title="Delete Area"
                            >
                              <Trash size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    {/* Column Body */}
                    <div style={{ padding: '0 12px 12px', flex: 1, overflowY: 'auto' }}>
                      <SortableContext id={col.id} items={columnTasks.map(t => t._id)} strategy={verticalListSortingStrategy}>
                         <DroppableColumn id={col.id}>
                           {columnTasks.map((t) => (
                             <SortableTask key={t._id} task={t} onEdit={handleEditTask} onDelete={handleDeleteTask} />
                           ))}
                         </DroppableColumn>
                      </SortableContext>
                      
                      {/* Inline Task Appender */}
                      {addingTaskCol === col.id ? (
                         <Card interactive style={{ padding: 12, marginBottom: 8, cursor: 'text' }}>
                            <input 
                               value={newTaskTitle}
                               onChange={(e) => setNewTaskTitle(e.target.value)}
                               onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleAddTaskSubmit(col.id);
                                  if (e.key === 'Escape') {
                                     setAddingTaskCol(null);
                                     setNewTaskTitle('');
                                  }
                               }}
                               onBlur={() => handleAddTaskSubmit(col.id)}
                               autoFocus
                               placeholder="What needs to be done?"
                               style={{ width: '100%', padding: '4px', fontSize: 13, border: 'none', backgroundColor: 'transparent', color: 'var(--text-primary)', outline: 'none' }}
                            />
                         </Card>
                      ) : (
                         <Button 
                           variant="ghost" 
                           size="sm" 
                           style={{ width: '100%', justifyContent: 'flex-start', marginTop: 8, color: 'var(--text-muted)' }}
                           onClick={() => {
                              setAddingTaskCol(col.id);
                              setNewTaskTitle('');
                           }}
                         >
                           <Plus size={14} style={{ marginRight: 6 }} /> Add Task
                         </Button>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Add Column */}
              <div style={{ minWidth: 280, width: '100%' }}>
                {addingColumn ? (
                  <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-subtle)', padding: 12 }}>
                    <input
                      value={newColumnTitle}
                      onChange={(e) => setNewColumnTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddColumnSubmit();
                        if (e.key === 'Escape') {
                          setAddingColumn(false);
                          setNewColumnTitle('');
                        }
                      }}
                      onBlur={handleAddColumnSubmit}
                      autoFocus
                      placeholder="Column name..."
                      style={{ width: '100%', padding: '6px 8px', fontSize: 13, border: '1px solid var(--border-subtle)', borderRadius: 6, backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)', outline: 'none' }}
                    />
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--text-muted)', backgroundColor: 'var(--bg-surface)', border: '1px dashed var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: 12 }}
                    onClick={() => {
                      setAddingColumn(true);
                      setNewColumnTitle('');
                    }}
                  >
                    <Plus size={14} style={{ marginRight: 6 }} /> Add Area
                  </Button>
                )}
              </div>
            </div>
            {/* Drag Overlay */}
            <DragOverlay>
              {activeTask ? (
                <Card style={{ padding: 12, cursor: 'grabbing', opacity: 0.9 }}>
                  <div style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.5 }}>
                    {activeTask.title}
                  </div>
                </Card>
              ) : null}
            </DragOverlay>
          </DndContext>
        </div>
      </div>

      {/* ═══ AI Right Panel ═══ */}
      <div style={{ width: isAIPanelOpen ? 320 : 0, flexShrink: 0, backgroundColor: 'var(--bg-surface)', borderLeft: isAIPanelOpen ? '1px solid var(--border-subtle)' : 'none', overflow: 'hidden', transition: 'width 150ms ease' }}>
        <div style={{ width: 320, height: '100%' }}>
          <AIPanel />
        </div>
      </div>
    </>
  );
}
