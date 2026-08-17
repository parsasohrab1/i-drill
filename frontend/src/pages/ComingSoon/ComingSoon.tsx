import { useNavigate } from 'react-router-dom'
import { Construction } from 'lucide-react'
import { EmptyState } from '@/components/UI'

interface ComingSoonProps {
  title: string
}

/**
 * Explicit placeholder for sidebar links that don't have a page yet.
 * Renders an honest "not available" state instead of silently redirecting
 * to the home page, which used to make broken navigation look like a bug.
 */
export default function ComingSoon({ title }: ComingSoonProps) {
  const navigate = useNavigate()

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">{title}</h1>
      </div>
      <EmptyState
        icon={<Construction className="w-16 h-16" aria-hidden="true" />}
        title="This section isn't available yet"
        description={`"${title}" is on the roadmap but hasn't been built. Nothing is broken — there's just no page here yet.`}
        action={{ label: 'Back to dashboard', onClick: () => navigate('/dashboard') }}
      />
    </div>
  )
}
