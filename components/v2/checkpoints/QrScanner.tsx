'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import jsQR from 'jsqr'
import { Camera } from 'lucide-react'

const CHECKPOINT_URL = /\/checkpoint\/([a-f0-9]{32})/

/**
 * In-app QR scanner for checkpoints. Decodes camera frames with jsQR (works on iPhone, where
 * the browser BarcodeDetector isn't available) and opens the checkpoint page it finds.
 */
export function QrScanner() {
  const router = useRouter()
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState<'starting' | 'scanning' | 'denied' | 'unsupported' | 'wrong-code'>('starting')

  useEffect(() => {
    let stream: MediaStream | null = null
    let frame = 0
    let stopped = false

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) return setStatus('unsupported')
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      } catch {
        return setStatus('denied')
      }
      const video = videoRef.current
      if (!video || stopped) return
      video.srcObject = stream
      await video.play().catch(() => {})
      setStatus('scanning')
      tick()
    }

    function tick() {
      if (stopped) return
      const video = videoRef.current
      const canvas = canvasRef.current
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        // Decode a downscaled frame; plenty for a printed QR and much cheaper
        const scale = Math.min(1, 480 / video.videoWidth)
        canvas.width = Math.round(video.videoWidth * scale)
        canvas.height = Math.round(video.videoHeight * scale)
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
          const code = jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' })
          if (code?.data) {
            const match = CHECKPOINT_URL.exec(code.data)
            if (match) {
              stopped = true
              router.push(`/checkpoint/${match[1]}`)
              return
            }
            setStatus('wrong-code')
          }
        }
      }
      frame = requestAnimationFrame(tick)
    }

    start()
    return () => {
      stopped = true
      cancelAnimationFrame(frame)
      stream?.getTracks().forEach(t => t.stop())
    }
  }, [router])

  return (
    <div className="flex flex-col gap-4">
      <div className="relative aspect-square w-full overflow-hidden rounded-[24px] border border-gl-hairline bg-black">
        <video ref={videoRef} playsInline muted className="absolute inset-0 size-full object-cover" />
        <canvas ref={canvasRef} className="hidden" />
        {/* Viewfinder */}
        <span aria-hidden className="absolute inset-[18%] rounded-[28px] border-[3px] border-white/80 shadow-[0_0_0_9999px_rgb(0_0_0/0.35)]" />
        {status !== 'scanning' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 p-6 text-center">
            <Camera className="size-10 text-gl-muted" />
            <p className="text-[15px] text-gl-fg">
              {status === 'starting' && 'Starting the camera…'}
              {status === 'denied' && 'Camera access is off. Allow it for this app in your phone settings, then try again.'}
              {status === 'unsupported' && 'This browser can’t use the camera. Open the app on your phone to scan.'}
              {status === 'wrong-code' && 'That QR code isn’t a Gaitens checkpoint.'}
            </p>
          </div>
        )}
      </div>
      <p className="text-center text-sm text-gl-muted">Point your camera at the QR code on the check station.</p>
    </div>
  )
}
