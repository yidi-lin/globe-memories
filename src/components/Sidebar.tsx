import type { ReactNode } from 'react'

interface Props {
  open: boolean
  title: string
  children: ReactNode
  onClose: () => void
}

export default function Sidebar({ open, title, children, onClose }: Props) {
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30" onClick={onClose} />
      )}
      <div
        className={`fixed top-0 right-0 h-full z-40 w-96 flex flex-col transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex-1 flex flex-col bg-slate-950/55 backdrop-blur-2xl border-l border-white/8 shadow-2xl p-5 min-h-0">
          <div className="flex items-center justify-between mb-5 flex-shrink-0">
            <h2 className="text-white/90 font-semibold text-sm tracking-wide">{title}</h2>
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-lg bg-white/8 border border-white/10 text-white/40 hover:bg-white/14 hover:text-white/70 backdrop-blur-sm transition-all flex items-center justify-center text-base leading-none"
            >
              ×
            </button>
          </div>
          <div className="flex-1 min-h-0 flex flex-col">
            {children}
          </div>
        </div>
      </div>
    </>
  )
}
