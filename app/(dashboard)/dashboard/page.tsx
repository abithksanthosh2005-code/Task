import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'
import type { Task, Project, ProjectMember } from '@/lib/types'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Fetch projects the user is a member of
  const { data: memberProjects } = await supabase
    .from('project_members')
    .select('project_id')
    .eq('user_id', user?.id)

  const projectIds = memberProjects?.map((m: { project_id: string }) => m.project_id) || []

  // Fetch projects
  const { data: projects } = await supabase
    .from('projects')
    .select('*')
    .in('id', projectIds)
    .order('created_at', { ascending: false })

  // Fetch tasks assigned to the user OR created by the user
  const { data: myTasks } = await supabase
    .from('tasks')
    .select('*, projects(name)')
    .or(`assigned_to.eq.${user?.id},created_by.eq.${user?.id}`)
    .neq('status', 'done')
    .order('due_date', { ascending: true })

  // Calculate stats
  const totalProjects = projects?.length || 0
  const activeTasks = myTasks?.length || 0
  const overdueTasks = myTasks?.filter((task: Task) => {
    if (!task.due_date) return false
    return new Date(task.due_date) < new Date()
  }).length || 0

  const todoTasks = myTasks?.filter((t: Task) => t.status === 'todo') || []
  const inProgressTasks = myTasks?.filter((t: Task) => t.status === 'in_progress') || []
  const reviewTasks = myTasks?.filter((t: Task) => t.status === 'review') || []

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

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-up">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back! Here&apos;s an overview of your work.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card className="glass-card hover-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Projects
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{totalProjects}</p>
          </CardContent>
        </Card>

        <Card className="glass-card hover-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Tasks
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{activeTasks}</p>
          </CardContent>
        </Card>

        <Card className="glass-card hover-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              In Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{inProgressTasks.length}</p>
          </CardContent>
        </Card>

        <Card className="glass-card hover-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-destructive">
              Overdue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-destructive">{overdueTasks}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Projects */}
        <Card className="glass-card hover-lift">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Projects</CardTitle>
            <Link href="/projects" className="text-sm text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {projects && projects.length > 0 ? (
              <ul className="space-y-3">
                {projects.slice(0, 5).map((project: Project) => (
                  <li key={project.id}>
                    <Link
                      href={`/projects/${project.id}`}
                      className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors"
                    >
                      <div>
                        <p className="font-medium">{project.name}</p>
                        {project.description && (
                          <p className="text-sm text-muted-foreground truncate max-w-xs">
                            {project.description}
                          </p>
                        )}
                      </div>
                      <Badge className={statusColors[project.status] || ''}>
                        {project.status}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No projects yet</p>
                <Link href="/projects" className="text-primary hover:underline text-sm">
                  Create your first project
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* My Tasks */}
        <Card className="glass-card hover-lift">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>My Tasks</CardTitle>
            <Link href="/tasks" className="text-sm text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {myTasks && myTasks.length > 0 ? (
              <ul className="space-y-3">
                {myTasks.slice(0, 5).map((task: Task & { projects?: { name: string } }) => {
                  const isOverdue = task.due_date && new Date(task.due_date) < new Date()
                  return (
                    <li key={task.id}>
                      <Link
                        href={`/projects/${task.project_id}`}
                        className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{task.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {task.projects?.name}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 ml-4">
                          <Badge className={priorityColors[task.priority]}>
                            {task.priority}
                          </Badge>
                          {task.due_date && (
                            <span className={`text-xs ${isOverdue ? 'text-destructive' : 'text-muted-foreground'}`}>
                              {new Date(task.due_date).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No tasks assigned to you</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tasks by Status */}
        <Card className="lg:col-span-2 glass-card hover-lift">
          <CardHeader>
            <CardTitle>Tasks Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg bg-muted/50">
                <h3 className="font-medium mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-muted-foreground"></span>
                  To Do ({todoTasks.length})
                </h3>
                <ul className="space-y-2">
                  {todoTasks.slice(0, 3).map((task: Task) => (
                    <li key={task.id} className="text-sm p-2 bg-background rounded">
                      {task.title}
                    </li>
                  ))}
                  {todoTasks.length > 3 && (
                    <li className="text-sm text-muted-foreground">
                      +{todoTasks.length - 3} more
                    </li>
                  )}
                </ul>
              </div>

              <div className="p-4 rounded-lg bg-blue-50">
                <h3 className="font-medium mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                  In Progress ({inProgressTasks.length})
                </h3>
                <ul className="space-y-2">
                  {inProgressTasks.slice(0, 3).map((task: Task) => (
                    <li key={task.id} className="text-sm p-2 bg-background rounded">
                      {task.title}
                    </li>
                  ))}
                  {inProgressTasks.length > 3 && (
                    <li className="text-sm text-muted-foreground">
                      +{inProgressTasks.length - 3} more
                    </li>
                  )}
                </ul>
              </div>

              <div className="p-4 rounded-lg bg-yellow-50">
                <h3 className="font-medium mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
                  In Review ({reviewTasks.length})
                </h3>
                <ul className="space-y-2">
                  {reviewTasks.slice(0, 3).map((task: Task) => (
                    <li key={task.id} className="text-sm p-2 bg-background rounded">
                      {task.title}
                    </li>
                  ))}
                  {reviewTasks.length > 3 && (
                    <li className="text-sm text-muted-foreground">
                      +{reviewTasks.length - 3} more
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
