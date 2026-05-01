import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { TaskList } from '@/components/task-list'
import { CreateTaskDialog } from '@/components/create-task-dialog'
import { ProjectSettings } from '@/components/project-settings'
import { AddMemberDialog } from '@/components/add-member-dialog'
import type { Task, ProjectMember, Profile } from '@/lib/types'

interface ProjectPageProps {
  params: Promise<{ id: string }>
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Fetch project
  const { data: project, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !project) {
    notFound()
  }

  // Check if user is a member and get their role
  const { data: membership } = await supabase
    .from('project_members')
    .select('role')
    .eq('project_id', id)
    .eq('user_id', user?.id)
    .single()

  if (!membership) {
    notFound()
  }

  const isAdmin = membership.role === 'admin'

  // Fetch project members
  const { data: membersData } = await supabase
    .from('project_members')
    .select('*')
    .eq('project_id', id)
    .order('joined_at', { ascending: true })

  // Fetch tasks
  const { data: tasksData } = await supabase
    .from('tasks')
    .select('*')
    .eq('project_id', id)
    .order('created_at', { ascending: false })

  const normalizedMembers = (membersData ?? []) as ProjectMember[]
  const normalizedTasks = (tasksData ?? []) as Task[]

  // Load referenced profiles in one query and join in memory.
  const profileIds = Array.from(
    new Set(
      [
        ...normalizedMembers.map(m => m.user_id),
        ...normalizedTasks.map(t => t.assigned_to).filter(Boolean),
      ] as string[],
    ),
  )

  const { data: profilesData } = profileIds.length
    ? await supabase.from('profiles').select('*').in('id', profileIds)
    : { data: [] as Profile[] }

  const profilesById = new Map((profilesData ?? []).map(p => [p.id, p]))

  const membersWithProfiles = normalizedMembers.map(member => ({
    ...member,
    profiles: profilesById.get(member.user_id) ?? null,
  }))

  const tasksWithProfiles = normalizedTasks.map(task => ({
    ...task,
    profiles: task.assigned_to ? profilesById.get(task.assigned_to) ?? null : null,
  }))

  const statusColors: Record<string, string> = {
    active: 'bg-green-100 text-green-700',
    completed: 'bg-blue-100 text-blue-700',
    archived: 'bg-muted text-muted-foreground',
  }

  // Task stats
  const taskStats = {
    total: tasksWithProfiles.length,
    todo: tasksWithProfiles.filter((t: Task) => t.status === 'todo').length,
    in_progress: tasksWithProfiles.filter((t: Task) => t.status === 'in_progress').length,
    review: tasksWithProfiles.filter((t: Task) => t.status === 'review').length,
    done: tasksWithProfiles.filter((t: Task) => t.status === 'done').length,
  }

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-up">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{project.name}</h1>
            <Badge className={statusColors[project.status]}>
              {project.status}
            </Badge>
          </div>
          {project.description && (
            <p className="text-muted-foreground mt-1">{project.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <CreateTaskDialog 
            projectId={id} 
            members={membersWithProfiles}
          />
          {isAdmin && <ProjectSettings project={project} />}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-3">
          {/* Task Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            <Card className="glass-card hover-lift">
              <CardContent className="py-4">
                <p className="text-2xl font-bold">{taskStats.total}</p>
                <p className="text-sm text-muted-foreground">Total</p>
              </CardContent>
            </Card>
            <Card className="glass-card hover-lift">
              <CardContent className="py-4">
                <p className="text-2xl font-bold">{taskStats.todo}</p>
                <p className="text-sm text-muted-foreground">To Do</p>
              </CardContent>
            </Card>
            <Card className="glass-card hover-lift">
              <CardContent className="py-4">
                <p className="text-2xl font-bold text-blue-600">{taskStats.in_progress}</p>
                <p className="text-sm text-muted-foreground">In Progress</p>
              </CardContent>
            </Card>
            <Card className="glass-card hover-lift">
              <CardContent className="py-4">
                <p className="text-2xl font-bold text-yellow-600">{taskStats.review}</p>
                <p className="text-sm text-muted-foreground">Review</p>
              </CardContent>
            </Card>
            <Card className="glass-card hover-lift">
              <CardContent className="py-4">
                <p className="text-2xl font-bold text-green-600">{taskStats.done}</p>
                <p className="text-sm text-muted-foreground">Done</p>
              </CardContent>
            </Card>
          </div>

          {/* Tasks */}
          <Card className="glass-card hover-lift">
            <CardHeader>
              <CardTitle>Tasks</CardTitle>
            </CardHeader>
            <CardContent>
              <TaskList 
                tasks={tasksWithProfiles}
                members={membersWithProfiles}
                isAdmin={isAdmin}
                projectId={id}
              />
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Team Members */}
          <Card className="glass-card hover-lift">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Team Members</CardTitle>
              {isAdmin && <AddMemberDialog projectId={id} />}
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {membersWithProfiles.map((member: ProjectMember & { profiles: Profile | null }) => {
                  const initials = member.profiles?.full_name
                    ? member.profiles.full_name.split(' ').map(n => n[0]).join('').toUpperCase()
                    : member.profiles?.email?.charAt(0).toUpperCase() || member.user_id.charAt(0).toUpperCase()

                  return (
                    <li key={member.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">
                            {member.profiles?.full_name || member.profiles?.email || member.user_id}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {member.profiles?.email || 'No profile row'}
                          </p>
                        </div>
                      </div>
                      <Badge variant={member.role === 'admin' ? 'default' : 'outline'}>
                        {member.role}
                      </Badge>
                    </li>
                  )
                })}
              </ul>
            </CardContent>
          </Card>

          {/* Project Info */}
          <Card className="glass-card hover-lift">
            <CardHeader>
              <CardTitle className="text-base">Project Info</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Created</span>
                <span>{new Date(project.created_at).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Updated</span>
                <span>{new Date(project.updated_at).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Your Role</span>
                <Badge variant={isAdmin ? 'default' : 'outline'}>
                  {membership.role}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
