import { Server, X } from 'lucide-react'

interface BackendContractModalProps {
  open: boolean
  onClose: () => void
}

export function BackendContractModal({ open, onClose }: BackendContractModalProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[#0E1014] border border-[#F4F3EE]/20 p-6 md:p-8 shadow-2xl">
        <button
          onClick={onClose}
          data-cursor="CLOSE"
          className="absolute top-5 right-5 p-2 rounded-full bg-[#14171D] text-[#8B8F99] hover:text-[#F4F3EE] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 font-mono-tech text-xs text-[#00F0FF] uppercase tracking-widest mb-2">
          <Server className="w-4 h-4" /> FASTAPI / FLASK INTEGRATION
        </div>
        <h2 className="font-display text-2xl font-bold uppercase mb-3">Backend &amp; Model API Contract</h2>
        <p className="text-sm text-[#8B8F99] mb-5">
          Vite proxies <code className="font-mono-tech text-[#F4F3EE]">/api/*</code> to{' '}
          <code className="font-mono-tech text-[#E8FF3B]">http://localhost:8000</code> (see{' '}
          <code className="font-mono-tech text-[#F4F3EE]">BACKEND_CONTRACT.md</code>). Expose these three routes in
          your Python backend:
        </p>

        <div className="space-y-4 font-mono-tech text-xs">
          <div className="p-4 rounded-xl bg-[#07080A] border border-[#F4F3EE]/12">
            <div className="text-[#10B981] font-bold mb-1">GET /api/health</div>
            <div className="text-[#8B8F99]">Returns 200 OK when trained demand, trip risk, and shedding models are loaded.</div>
          </div>

          <div className="p-4 rounded-xl bg-[#07080A] border border-[#F4F3EE]/12">
            <div className="text-[#E8FF3B] font-bold mb-1">POST /api/infer (multipart/form-data)</div>
            <div className="text-[#8B8F99] mb-2">
              Receives uploaded <code className="text-[#F4F3EE]">files</code> from the test folder +{' '}
              <code className="text-[#F4F3EE]">cutoff</code> float. Returns <code className="text-[#F4F3EE]">InferenceResponse</code> JSON.
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#07080A] border border-[#F4F3EE]/12">
            <div className="text-[#00F0FF] font-bold mb-1">POST /api/infer-path (application/json)</div>
            <div className="text-[#8B8F99]">
              Body: <code className="text-[#F4F3EE]">{`{ "folder_path": "data/test", "cutoff": 0.42 }`}</code>. Runs
              inference directly on a local directory.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
