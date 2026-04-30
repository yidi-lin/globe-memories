import type { ReactNode } from 'react'

interface Props {
  open: boolean
  title: string
  children: ReactNode
  onClose: () => void
  minimal?: boolean
}

export default function Sidebar({ open, title, children, onClose, minimal = false }: Props) {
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
        <div className={`flex-1 flex flex-col backdrop-blur-2xl shadow-2xl p-5 min-h-0 border-l transition-colors duration-500 ${
          minimal
            ? 'bg-white/75 border-black/8'
            : 'bg-slate-950/55 border-white/8'
        }`}>
          <div className="flex items-center justify-between mb-5 flex-shrink-0">
            <h2 className={`font-semibold text-sm tracking-wide transition-colors duration-500 ${minimal ? 'text-slate-700' : 'text-white/90'}`}>
              {title}
            </h2>
            <button
              onClick={onClose}
              className={`w-7 h-7 rounded-lg border backdrop-blur-sm transition-all flex items-center justify-center text-base leading-none ${
                minimal
                  ? 'bg-black/5 border-black/8 text-slate-400 hover:bg-black/10 hover:text-slate-600'
                  : 'bg-white/8 border-white/10 text-white/40 hover:bg-white/14 hover:text-white/70'
              }`}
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
