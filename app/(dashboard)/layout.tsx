import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Sidebar } from '@/components/sidebar'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  return (
    <div className="relative min-h-screen flex app-bg overflow-hidden">
      <div className="app-orb-a" />
      <div className="app-orb-b" />
      <Sidebar user={user} profile={profile} />
      <main className="relative z-10 flex-1 overflow-auto">
        {children}
      </main>
    </div>
  )
}
