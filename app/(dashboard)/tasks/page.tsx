import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'
import type { Task } from '@/lib/types'

export default async function MyTasksPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Fetch tasks assigned to the user OR created by the user
  const { data: tasks } = await supabase
    .from('tasks')
    .select('*, projects(id, name)')
    .or(`assigned_to.eq.${user?.id},created_by.eq.${user?.id}`)
    .order('due_date', { ascending: true, nullsFirst: false })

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

  // Group tasks by status
  const todoTasks = tasks?.filter((t: Task) => t.status === 'todo') || []
  const inProgressTasks = tasks?.filter((t: Task) => t.status === 'in_progress') || []
  const reviewTasks = tasks?.filter((t: Task) => t.status === 'review') || []
  const doneTasks = tasks?.filter((t: Task) => t.status === 'done') || []

  const TaskCard = ({ task }: { task: Task & { projects?: { id: string; name: string } } }) => {
    const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done'

    return (
      <Link href={`/projects/${task.project_id}`}>
        <div className="p-3 rounded-lg bg-background border border-border hover:border-primary/50 transition-colors">
          <p className={`font-medium text-sm ${task.status === 'done' ? 'line-through text-muted-foreground' : ''}`}>
            {task.title}
          </p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-muted-foreground">
              {task.projects?.name}
            </span>
            <div className="flex items-center gap-2">
              <Badge className={`text-xs ${priorityColors[task.priority]}`}>
                {task.priority}
              </Badge>
              {task.due_date && (
                <span className={`text-xs ${isOverdue ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
                  {new Date(task.due_date).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
    )
  }

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-up">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">My Tasks</h1>
        <p className="text-muted-foreground">Tasks assigned to you or created by you across projects</p>
      </div>

      {tasks && tasks.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* To Do */}
          <Card className="glass-card hover-lift">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-muted-foreground"></span>
                To Do
                <Badge variant="secondary" className="ml-auto">{todoTasks.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {todoTasks.map((task: Task & { projects?: { id: string; name: string } }) => (
                <TaskCard key={task.id} task={task} />
              ))}
              {todoTasks.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No tasks</p>
              )}
            </CardContent>
          </Card>

          {/* In Progress */}
          <Card className="glass-card hover-lift">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                In Progress
                <Badge variant="secondary" className="ml-auto">{inProgressTasks.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {inProgressTasks.map((task: Task & { projects?: { id: string; name: string } }) => (
                <TaskCard key={task.id} task={task} />
              ))}
              {inProgressTasks.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No tasks</p>
              )}
            </CardContent>
          </Card>

          {/* Review */}
          <Card className="glass-card hover-lift">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
                Review
                <Badge variant="secondary" className="ml-auto">{reviewTasks.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {reviewTasks.map((task: Task & { projects?: { id: string; name: string } }) => (
                <TaskCard key={task.id} task={task} />
              ))}
              {reviewTasks.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No tasks</p>
              )}
            </CardContent>
          </Card>

          {/* Done */}
          <Card className="glass-card hover-lift">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                Done
                <Badge variant="secondary" className="ml-auto">{doneTasks.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {doneTasks.slice(0, 10).map((task: Task & { projects?: { id: string; name: string } }) => (
                <TaskCard key={task.id} task={task} />
              ))}
              {doneTasks.length > 10 && (
                <p className="text-sm text-muted-foreground text-center">
                  +{doneTasks.length - 10} more
                </p>
              )}
              {doneTasks.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No tasks</p>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="glass-card hover-lift">
          <CardContent className="py-12 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <h3 className="text-lg font-medium">No tasks yet</h3>
            <p className="text-muted-foreground mt-1">
              Tasks assigned to you or created by you will appear here.
            </p>
            <div className="mt-6">
              <Link href="/projects">
                <button className="text-primary hover:underline">
                  Browse Projects
                </button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
