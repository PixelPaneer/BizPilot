import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Camera, Keyboard, LoaderCircle, Mic, Square, Upload } from 'lucide-react'
import { extractBillDraft } from '../../utils/billDraftApi'
import {
  MAX_RECORDING_SECONDS,
  canRecord,
  describeMicError,
  prepareBillImage,
  startRecording,
} from '../../utils/mediaCapture'

const MAX_AUDIO_BYTES = 5 * 1024 * 1024

const cardBase = 'flex flex-col gap-3 rounded-xl border px-4 py-3'
const smallButton =
  'inline-flex items-center gap-1.5 rounded-full border border-forest px-3 py-1.5 text-xs font-medium text-forest transition-colors hover:bg-sage-light disabled:cursor-not-allowed disabled:opacity-60'

function describeReadError(error) {
  if (error?.code === 'AI_UNAVAILABLE') {
    return 'The assistant could not read this right now. Please try again, or type the items.'
  }
  return error?.message || 'Something went wrong. Please try again.'
}

// What the owner says the bill is. "auto" lets the app work it out from the bill (it can be wrong, and
// most bills do not say); a choice here is used instead of its guess.
const BILL_KINDS = [
  { key: 'auto', label: 'Let the app decide', type: undefined },
  { key: 'SALE', label: 'Sale', type: 'SALE' },
  { key: 'PURCHASE', label: 'Purchase', type: 'PURCHASE' },
]

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60)
  return `${minutes}:${String(totalSeconds % 60).padStart(2, '0')}`
}

// The three ways to fill in the list. Typing is just the editor below. A bill photo (taken with the
// camera or picked from the device) and a voice note (recorded live or picked from the device) are
// sent to the server, which answers with a draft; `onDraft(draft, 'photo' | 'voice')` receives it.
// Nothing is saved here, and the picture or recording is not kept after it is sent.
function ReadInputPanel({ disabled = false, onDraft }) {
  const [status, setStatus] = useState('idle') // 'idle' | 'recording' | 'reading'
  const [error, setError] = useState('')
  const [seconds, setSeconds] = useState(0)
  const [readingWhat, setReadingWhat] = useState('')
  const [billKind, setBillKind] = useState('auto')
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraOpening, setCameraOpening] = useState(false)
  const [cameraStream, setCameraStream] = useState(null)
  const [cameraReady, setCameraReady] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [capturedPhoto, setCapturedPhoto] = useState(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('')
  const recorderRef = useRef(null)
  const cameraStreamRef = useRef(null)
  const cameraRequestRef = useRef(0)
  const cameraVideo = useRef(null)
  const photoPreviewUrlRef = useRef(null)
  const photoInput = useRef(null)
  const audioInput = useRef(null)
  const onDraftRef = useRef(onDraft)

  // The owner can edit or save a list while the file is being read.
  useLayoutEffect(() => {
    onDraftRef.current = onDraft
  }, [onDraft])

  // Leaving the page while recording lets go of the microphone.
  useEffect(() => () => recorderRef.current?.cancel(), [])

  // Stop the camera if the owner navigates away while its preview is open.
  useEffect(() => () => {
    cameraRequestRef.current += 1
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop())
    if (photoPreviewUrlRef.current) URL.revokeObjectURL(photoPreviewUrlRef.current)
  }, [])

  useEffect(() => {
    if (!cameraStream || !cameraVideo.current) return
    const video = cameraVideo.current
    video.srcObject = cameraStream
    video.play().catch(() => {
      setCameraError('Could not start the camera preview. Check browser permissions and try again.')
    })
    return () => {
      video.srcObject = null
    }
  }, [cameraStream])

  useEffect(() => {
    if (status !== 'recording') return undefined
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => clearInterval(timer)
  }, [status])

  const busy = disabled || status !== 'idle' || cameraOpening

  function stopCamera() {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop())
    cameraStreamRef.current = null
    setCameraStream(null)
    setCameraReady(false)
  }

  function clearPhotoPreview() {
    if (photoPreviewUrlRef.current) URL.revokeObjectURL(photoPreviewUrlRef.current)
    photoPreviewUrlRef.current = null
    setPhotoPreviewUrl('')
    setCapturedPhoto(null)
  }

  function closeCamera() {
    cameraRequestRef.current += 1
    stopCamera()
    clearPhotoPreview()
    setCameraOpening(false)
    setCameraOpen(false)
    setCameraError('')
  }

  async function openCamera(isRetake = false) {
    const requestId = ++cameraRequestRef.current
    setError('')
    setCameraError('')
    setCameraReady(false)
    setCameraOpening(true)
    if (!navigator.mediaDevices?.getUserMedia) {
      const message = 'Camera access is unavailable in this browser. Use Upload photo instead.'
      if (isRetake) setCameraError(message)
      else setError(message)
      setCameraOpening(false)
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' } },
      })
      if (cameraRequestRef.current !== requestId) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      if (isRetake) clearPhotoPreview()
      cameraStreamRef.current = stream
      setCameraStream(stream)
      setCameraOpen(true)
    } catch (caught) {
      const message =
        caught?.name === 'NotAllowedError' || caught?.name === 'SecurityError'
          ? 'Camera access was blocked. Allow camera access for this site, then try again.'
          : caught?.name === 'NotFoundError' || caught?.name === 'OverconstrainedError'
            ? 'No camera was found on this device. Use Upload photo instead.'
            : caught?.name === 'NotReadableError'
              ? 'The camera is being used by another app. Close it and try again.'
              : 'Could not open the camera. Check browser permissions and try again.'
      if (cameraRequestRef.current === requestId) {
        if (isRetake) setCameraError(message)
        else setError(message)
      }
    } finally {
      if (cameraRequestRef.current === requestId) setCameraOpening(false)
    }
  }

  async function read(input, origin) {
    setStatus('reading')
    setReadingWhat(origin === 'voice' ? 'your voice note' : 'your bill')
    setError('')
    try {
      const draft = await extractBillDraft(input)
      onDraftRef.current(draft, origin)
    } catch (caught) {
      setError(describeReadError(caught))
    } finally {
      setStatus('idle')
    }
  }

  async function processPhoto(file) {
    if (!file) return
    setStatus('reading')
    setReadingWhat('your bill')
    setError('')
    try {
      const image = await prepareBillImage(file)
      await read({ image, type: BILL_KINDS.find((kind) => kind.key === billKind)?.type }, 'photo')
    } catch (caught) {
      setError(describeReadError(caught))
      setStatus('idle')
    }
  }

  function handlePhoto(event) {
    const file = event.target.files?.[0]
    event.target.value = '' // so choosing the same picture again still works
    processPhoto(file)
  }

  async function takeCameraPhoto() {
    const video = cameraVideo.current
    if (!video?.videoWidth || !video.videoHeight) {
      setCameraError('Wait for the camera preview, then take the photo.')
      return
    }

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))
    if (!blob) {
      setCameraError('Could not capture the photo. Please try again.')
      return
    }

    const photo = new File([blob], 'bill.jpg', { type: 'image/jpeg' })
    const previewUrl = URL.createObjectURL(photo)
    stopCamera()
    photoPreviewUrlRef.current = previewUrl
    setCapturedPhoto(photo)
    setPhotoPreviewUrl(previewUrl)
    setCameraError('')
  }

  async function useCapturedPhoto() {
    if (!capturedPhoto) return
    const photo = capturedPhoto
    closeCamera()
    await processPhoto(photo)
  }

  function handleAudioFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('audio/')) {
      setError('Choose an audio file (webm, ogg, mp3, m4a or wav).')
      return
    }
    if (file.size > MAX_AUDIO_BYTES) {
      setError('That voice note is larger than 5 MB. Record a shorter one.')
      return
    }
    read({ audio: file }, 'voice')
  }

  async function beginRecording() {
    setError('')
    try {
      recorderRef.current = await startRecording({ onLimit: finishRecording })
      setSeconds(0)
      setStatus('recording')
    } catch (caught) {
      setError(caught?.name ? describeMicError(caught) : caught.message)
    }
  }

  async function finishRecording() {
    const recorder = recorderRef.current
    if (!recorder) return
    recorderRef.current = null
    setStatus('reading')
    const audio = await recorder.stop()
    if (!audio || audio.size === 0) {
      setError('Nothing was recorded. Please try again.')
      setStatus('idle')
      return
    }
    if (audio.size > MAX_AUDIO_BYTES) {
      setError('That recording is too long. Please record a shorter one.')
      setStatus('idle')
      return
    }
    await read({ audio }, 'voice')
  }

  const recording = status === 'recording'

  return (
    <div>
      <div role="group" aria-label="How to add items" className="grid gap-2 sm:grid-cols-3">
        <div className={`${cardBase} border-forest bg-sage-light text-deep`}>
          <span className="flex items-center gap-3">
            <Keyboard size={20} className="shrink-0" aria-hidden="true" />
            <span>
              <span className="block text-sm font-medium">Type items</span>
              <span className="block text-xs text-muted">Add products one by one below</span>
            </span>
          </span>
        </div>

        <div className={`${cardBase} border-line bg-white text-ink`}>
          <span className="flex items-center gap-3">
            <Camera size={20} className="shrink-0 text-forest" aria-hidden="true" />
            <span>
              <span className="block text-sm font-medium">Scan a bill</span>
              <span className="block text-xs text-muted">Take a photo or upload one</span>
            </span>
          </span>
          <span className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={openCamera} className={smallButton}>
              <Camera size={14} aria-hidden="true" />
              Take photo
            </button>
            <button type="button" disabled={busy} onClick={() => photoInput.current?.click()} className={smallButton}>
              <Upload size={14} aria-hidden="true" />
              Upload photo
            </button>
          </span>
          <span role="group" aria-label="What kind of bill is this?" className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
            This bill is:
            {BILL_KINDS.map((kind) => (
              <button
                key={kind.key}
                type="button"
                aria-pressed={billKind === kind.key}
                disabled={busy}
                onClick={() => setBillKind(kind.key)}
                className={`rounded-full border px-2.5 py-1 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                  billKind === kind.key
                    ? 'border-forest bg-forest text-white'
                    : 'border-line text-ink hover:bg-sage-light'
                }`}
              >
                {kind.label}
              </button>
            ))}
          </span>
          <input
            ref={photoInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            aria-label="Upload a photo of a bill"
            onChange={handlePhoto}
          />
        </div>

        <div className={`${cardBase} ${recording ? 'border-danger-text bg-danger-bg' : 'border-line bg-white'} text-ink`}>
          <span className="flex items-center gap-3">
            <Mic size={20} className={`shrink-0 ${recording ? 'text-danger-text' : 'text-forest'}`} aria-hidden="true" />
            <span>
              <span className="block text-sm font-medium">Speak</span>
              <span className="block text-xs text-muted">
                {recording
                  ? `Recording ${formatTime(seconds)} of ${formatTime(MAX_RECORDING_SECONDS)}`
                  : 'Say what you sold or received'}
              </span>
            </span>
          </span>
          <span className="flex flex-wrap gap-2">
            {recording ? (
              <button type="button" onClick={finishRecording} className={smallButton}>
                <Square size={14} aria-hidden="true" />
                Stop and read
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={busy || !canRecord()}
                  title={canRecord() ? undefined : 'Recording is not available in this browser'}
                  onClick={beginRecording}
                  className={smallButton}
                >
                  <Mic size={14} aria-hidden="true" />
                  Record
                </button>
                <button type="button" disabled={busy} onClick={() => audioInput.current?.click()} className={smallButton}>
                  <Upload size={14} aria-hidden="true" />
                  Upload voice note
                </button>
              </>
            )}
          </span>
          <input
            ref={audioInput}
            type="file"
            accept="audio/*"
            hidden
            aria-label="Upload a voice note"
            onChange={handleAudioFile}
          />
        </div>
      </div>

      {status === 'reading' && (
        <p role="status" className="mt-3 flex items-center gap-2 text-sm text-muted">
          <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
          Reading {readingWhat || 'your input'}... this can take up to a minute.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger-text">
          {error}
        </p>
      )}
      {cameraOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/70 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeCamera()
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="camera-dialog-title"
            className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl"
          >
            <h2 id="camera-dialog-title" className="text-lg font-semibold text-ink">
              {capturedPhoto ? 'Review your photo' : 'Take a photo of the bill'}
            </h2>
            {capturedPhoto ? (
              <img
                src={photoPreviewUrl}
                alt="Preview of the captured bill photo"
                className="mt-4 max-h-[65dvh] w-full rounded-xl bg-ink object-contain"
              />
            ) : (
              <>
                <video
                  ref={cameraVideo}
                  autoPlay
                  playsInline
                  muted
                  onLoadedMetadata={() => setCameraReady(true)}
                  className="mt-4 max-h-[65dvh] w-full rounded-xl bg-ink object-contain"
                />
              </>
            )}
            {cameraOpening && (
              <p role="status" className="mt-3 text-sm text-muted">
                Opening camera...
              </p>
            )}
            {cameraError && (
              <p role="alert" className="mt-3 text-sm text-danger-text">
                {cameraError}
              </p>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={closeCamera} className={smallButton}>
                Cancel
              </button>
              {capturedPhoto ? (
                <>
                  <button
                    type="button"
                    disabled={cameraOpening || disabled}
                    onClick={() => openCamera(true)}
                    className={smallButton}
                  >
                    Retake photo
                  </button>
                  <button
                    type="button"
                    onClick={useCapturedPhoto}
                    className="rounded-full bg-forest px-4 py-2 text-sm font-medium text-white hover:bg-deep"
                  >
                    Use photo
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={!cameraReady || disabled || cameraOpening}
                  onClick={takeCameraPhoto}
                  className="rounded-full bg-forest px-4 py-2 text-sm font-medium text-white hover:bg-deep disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Capture photo
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ReadInputPanel
