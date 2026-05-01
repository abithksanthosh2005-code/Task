'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'

export function CreateProjectDialog() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault()
  setError(null)
  setLoading(true)

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    setError('You must be logged in to create a project')
    setLoading(false)
    return
  }

  // 1. Create the Project
  const { data: newProject, error: createError } = await supabase
    .from('projects')
    .insert({
      name,
      description: description || null,
      created_by: user.id,
    })
    .select()
    .single()

  if (createError) {
    setError(createError.message)
    setLoading(false)
    return
  }

  // 2. CRITICAL STEP: Add yourself as an 'admin' member
  // Without this, the 'proj_select_flat' policy will hide the project from you.
  const { error: memberError } = await supabase
    .from('project_members')
    .insert({
      project_id: newProject.id,
      user_id: user.id,
      role: 'admin' // Ensures you have 'admin' permissions
    })

  if (memberError) {
    console.error('Failed to add creator as member:', memberError)
    // You might want to handle this error specifically
  }

  // 3. Cleanup and Refresh
  setOpen(false)
  setName('')
  setDescription('')
  setLoading(false)
  router.refresh() // This triggers the projects/page.tsx to re-fetch
}

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Project
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Project</DialogTitle>
          <DialogDescription>
            Create a new project to organize your tasks and collaborate with your team.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="name">Project Name</FieldLabel>
              <Input
                id="name"
                placeholder="Enter project name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="description">Description (optional)</FieldLabel>
              <Textarea
                id="description"
                placeholder="What is this project about?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </Field>
          </FieldGroup>

          {error && (
            <p className="text-sm text-destructive mt-4">{error}</p>
          )}

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !name.trim()}>
              {loading ? <Spinner className="mr-2" /> : null}
              Create Project
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
