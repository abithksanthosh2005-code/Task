'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Task, ProjectMember, Profile, TaskStatus, TaskPriority } from '@/lib/types'

interface TaskListProps {
  tasks: (Task & { profiles?: Profile | null })[]
  members: (ProjectMember & { profiles?: Profile | null })[]
  isAdmin: boolean
  projectId: string
}

const statusOptions: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'review', label: 'Review' },
  { value: 'done', label: 'Done' },
]

const priorityColors: Record<string, string> = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-blue-100 text-blue-700',
  high: 'bg-orange-100 text-orange-700',
  urgent: 'bg-red-100 text-red-700',
}

const statusColors: Record<string, string> = {
  todo: 'bg-muted text-muted-foreground',
  in_progress: 'bg-blue-100 text-blue-700',
  review: 'bg-yellow-100 text-yellow-700',
  done: 'bg-green-100 text-green-700',
}

export function TaskList({ tasks, members, isAdmin, projectId }: TaskListProps) {
  const memberOptions = members ?? []
  const router = useRouter()
  const [filter, setFilter] = useState<string>('all')

  const filteredTasks = filter === 'all' 
    ? tasks 
    : tasks.filter(task => task.status === filter)

  const updateTaskStatus = async (taskId: string, status: TaskStatus) => {
    const supabase = createClient()
    await supabase
      .from('tasks')
      .update({ status })
      .eq('id', taskId)
    
    router.refresh()
  }

  const updateTaskAssignee = async (taskId: string, assigneeId: string | null) => {
    const supabase = createClient()
    await supabase
      .from('tasks')
      .update({ assigned_to: assigneeId === 'unassigned' ? null : assigneeId })
      .eq('id', taskId)
    
    router.refresh()
  }

  const deleteTask = async (taskId: string) => {
    const supabase = createClient()
    await supabase
      .from('tasks')
      .delete()
      .eq('id', taskId)
    
    router.refresh()
  }

  if (tasks.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">No tasks yet. Create your first task to get started.</p>
      </div>
    )
  }

  return (
    <div>
      {/* Filter */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-sm text-muted-foreground">Filter:</span>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            {statusOptions.map(option => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Task List */}
      <div className="space-y-2">
        {filteredTasks.map((task) => {
          const assignee = task.profiles
          const initials = assignee?.full_name
            ? assignee.full_name.split(' ').map(n => n[0]).join('').toUpperCase()
            : assignee?.email?.charAt(0).toUpperCase() || null

          const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done'

          return (
            <div
              key={task.id}
              className="flex items-center gap-4 p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors"
            >
              {/* Status Indicator */}
              <div className={`w-2 h-2 rounded-full ${
                task.status === 'done' ? 'bg-green-500' :
                task.status === 'in_progress' ? 'bg-blue-500' :
                task.status === 'review' ? 'bg-yellow-500' : 'bg-muted-foreground'
              }`} />

              {/* Task Info */}
              <div className="flex-1 min-w-0">
                <p className={`font-medium ${task.status === 'done' ? 'line-through text-muted-foreground' : ''}`}>
                  {task.title}
                </p>
                {task.description && (
                  <p className="text-sm text-muted-foreground truncate">
                    {task.description}
                  </p>
                )}
              </div>

              {/* Priority */}
              <Badge className={priorityColors[task.priority]}>
                {task.priority}
              </Badge>

              {/* Due Date */}
              {task.due_date && (
                <span className={`text-sm ${isOverdue ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
                  {new Date(task.due_date).toLocaleDateString()}
                </span>
              )}

              {/* Assignee */}
              <Select
                value={task.assigned_to || 'unassigned'}
                onValueChange={(value) => updateTaskAssignee(task.id, value)}
              >
                <SelectTrigger className="w-40">
                  <SelectValue>
                    {assignee ? (
                      <div className="flex items-center gap-2">
                        <Avatar className="h-5 w-5">
                          <AvatarFallback className="text-xs">{initials}</AvatarFallback>
                        </Avatar>
                        <span className="truncate">{assignee.full_name || assignee.email}</span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">Unassigned</span>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {memberOptions.map(member => (
                    <SelectItem key={member.user_id} value={member.user_id}>
                      {member.profiles?.full_name || member.profiles?.email || member.user_id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Status */}
              <Select
                value={task.status}
                onValueChange={(value) => updateTaskStatus(task.id, value as TaskStatus)}
              >
                <SelectTrigger className="w-32">
                  <SelectValue>
                    <Badge className={statusColors[task.status]}>
                      {statusOptions.find(s => s.value === task.status)?.label}
                    </Badge>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Actions */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                    </svg>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => updateTaskStatus(task.id, 'done')}
                    disabled={task.status === 'done'}
                  >
                    Mark as Done
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => deleteTask(task.id)}
                    className="text-destructive"
                  >
                    Delete Task
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        })}
      </div>

      {filteredTasks.length === 0 && (
        <p className="text-center py-8 text-muted-foreground">
          No tasks match the current filter.
        </p>
      )}
    </div>
  )
}
