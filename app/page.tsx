import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect('/dashboard')
  }

  const features = [
    {
      title: 'Project Management',
      desc: 'Create and organize projects with clear ownership, milestones, and team visibility.',
      icon: (
        <svg suppressHydrationWarning className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
    },
    {
      title: 'Task Tracking',
      desc: 'Assign work, set due dates, and move tasks from backlog to done without losing momentum.',
      icon: (
        <svg suppressHydrationWarning className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
    {
      title: 'Role-Based Access',
      desc: 'Admins and members get purpose-built permissions to keep collaboration secure and simple.',
      icon: (
        <svg suppressHydrationWarning className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
    },
  ]

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(1200px_700px_at_50%_-100px,oklch(0.98_0.03_82),transparent),linear-gradient(to_bottom,oklch(0.99_0.005_95),oklch(0.97_0.012_95))]">
      <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[oklch(0.88_0.08_80)]/50 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-0 h-52 w-52 rounded-full bg-[oklch(0.92_0.05_220)]/40 blur-3xl" />
      <div className="relative z-10 min-h-screen flex flex-col">
      <header className="border-b border-border/70 backdrop-blur-md bg-background/75">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-black tracking-tight">TaskFlow</h1>
          <div className="flex items-center gap-3">
            <Link href="/auth/login">
              <Button variant="ghost" className="hover:bg-black/5 transition-all duration-300">Sign In</Button>
            </Link>
            <Link href="/auth/sign-up">
              <Button className="shadow-lg shadow-black/10 hover:-translate-y-0.5 transition-all duration-300">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="container mx-auto px-4 pt-16 pb-20">
          <section className="mx-auto max-w-4xl text-center animate-fade-up">
            <div className="inline-flex items-center rounded-full border border-black/10 bg-white/70 px-4 py-1.5 text-xs font-semibold tracking-wide text-foreground/70 backdrop-blur-sm">
              Built for focused teams
            </div>
            <h2 className="mt-6 text-4xl md:text-6xl font-black tracking-tight text-balance leading-[0.98]">
              Plan Faster. Ship Smarter.
              <span className="block text-transparent bg-clip-text bg-[linear-gradient(90deg,oklch(0.22_0_0),oklch(0.42_0.12_80))]">
                Keep Every Task Moving.
              </span>
            </h2>
            <p className="mt-6 text-lg md:text-xl text-muted-foreground text-pretty max-w-3xl mx-auto">
              TaskFlow helps teams organize projects, assign tasks, and track progress with role-based access control.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-up-delay-1">
              <Link href="/auth/sign-up">
                <Button size="lg" className="w-44 sm:w-auto shadow-xl shadow-black/15 hover:-translate-y-0.5 transition-all duration-300">Start Free</Button>
              </Link>
              <Link href="/auth/login">
                <Button size="lg" variant="outline" className="w-44 sm:w-auto bg-white/75 backdrop-blur-sm hover:bg-white transition-all duration-300">Sign In</Button>
              </Link>
            </div>
          </section>

          <section className="mx-auto mt-16 max-w-5xl grid grid-cols-1 sm:grid-cols-3 gap-3 text-center animate-fade-up-delay-2">
            <div className="rounded-xl border border-border/70 bg-white/70 backdrop-blur-sm p-4">
              <p className="text-2xl font-black">3x</p>
              <p className="text-sm text-muted-foreground">Faster planning cycles</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-white/70 backdrop-blur-sm p-4">
              <p className="text-2xl font-black">100%</p>
              <p className="text-sm text-muted-foreground">Role-aware collaboration</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-white/70 backdrop-blur-sm p-4">
              <p className="text-2xl font-black">1 view</p>
              <p className="text-sm text-muted-foreground">Projects, tasks, and owners</p>
            </div>
          </section>

          <section className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className="group p-6 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-sm shadow-sm hover:shadow-xl hover:shadow-black/10 hover:-translate-y-1 transition-all duration-400 animate-fade-up"
                style={{ animationDelay: `${0.12 * index + 0.2}s` }}
              >
                <div className="w-11 h-11 rounded-xl bg-[linear-gradient(135deg,oklch(0.95_0.02_82),oklch(0.9_0.04_82))] text-foreground flex items-center justify-center mb-4 transition-transform duration-300 group-hover:rotate-3 group-hover:scale-105">
                  {feature.icon}
                </div>
                <h3 className="font-bold text-xl tracking-tight">{feature.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  {feature.desc}
                </p>
              </div>
            ))}
          </section>
        </div>
      </main>

      <footer className="border-t border-border/70 py-6 bg-background/75 backdrop-blur-md">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          TaskFlow - Plan clearly. Deliver confidently.
        </div>
      </footer>
      </div>
    </div>
  )
}
