import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'
import { CreateProjectDialog } from '@/components/create-project-dialog'
import type { Project, ProjectMember } from '@/lib/types'

export default async function ProjectsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return null
  }

  // Fetch projects the user is a member of OR created
  // This handles the case where the trigger hasn't run yet
  const { data: projects, error: projectsError } = await supabase
    .from('projects')
    .select(`
      *,
      project_members(count),
      tasks(count)
    `)
    .order('created_at', { ascending: false })

  // Fetch user's roles for each project
  const { data: memberProjects } = await supabase
    .from('project_members')
    .select('project_id, role')
    .eq('user_id', user.id)

  const statusColors: Record<string, string> = {
    active: 'bg-green-100 text-green-700',
    completed: 'bg-blue-100 text-blue-700',
    archived: 'bg-muted text-muted-foreground',
  }

  // Create a map of project roles for the current user
  const projectRoles = new Map<string, string>(
    memberProjects?.map((m: Pick<ProjectMember, 'project_id' | 'role'>) => [m.project_id, m.role]) || []
  )

  // Filter projects to only show those where user is a member or creator
  const userProjectIds = new Set(memberProjects?.map(m => m.project_id) || [])
  const filteredProjects = projects?.filter(p => 
    userProjectIds.has(p.id) || p.created_by === user.id
  ) || []

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-up">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-muted-foreground">Manage your projects and teams</p>
        </div>
        <CreateProjectDialog />
      </div>

      {filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map((project: Project & { project_members: { count: number }[], tasks: { count: number }[] }) => {
            const memberCount = project.project_members?.[0]?.count || 0
            const taskCount = project.tasks?.[0]?.count || 0
            const userRole = projectRoles.get(project.id)

            return (
              <Link key={project.id} href={`/projects/${project.id}`}>
                <Card className="glass-card hover-lift hover:border-primary/50 transition-colors cursor-pointer h-full">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="truncate">{project.name}</CardTitle>
                        {project.description && (
                          <CardDescription className="line-clamp-2 mt-1">
                            {project.description}
                          </CardDescription>
                        )}
                      </div>
                      <Badge className={statusColors[project.status]}>
                        {project.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                        {memberCount} member{memberCount !== 1 ? 's' : ''}
                      </span>
                      <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                        {taskCount} task{taskCount !== 1 ? 's' : ''}
                      </span>
                      {userRole === 'admin' && (
                        <Badge variant="outline" className="ml-auto">
                          Admin
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      ) : (
        <Card className="glass-card hover-lift">
          <CardContent className="py-12 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium">No projects yet</h3>
            <p className="text-muted-foreground mt-1">
              Get started by creating your first project.
            </p>
            <div className="mt-6">
              <CreateProjectDialog />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
