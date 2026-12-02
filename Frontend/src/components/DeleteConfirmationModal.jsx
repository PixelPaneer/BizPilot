import { useEffect, useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import { useAppTranslations } from '../context/LanguageContext'

function DeleteConfirmationModal({ product, onConfirm, onCancel }) {
  const t = useAppTranslations()
  const deleteT = t.inventory.delete
  const [isDeleting, setIsDeleting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleConfirm() {
    if (isDeleting) return
    setIsDeleting(true)
    setErrorMessage('')
    try {
      // The parent closes this pop-up once the server has deleted the product.
      await onConfirm()
    } catch (error) {
      setErrorMessage(error?.message || t.common.unexpectedError)
      setIsDeleting(false)
    }
  }

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-title"
        aria-describedby="delete-description"
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger-text">
          <TriangleAlert size={22} aria-hidden="true" />
        </div>

        <h2 id="delete-title" className="mt-4 text-xl font-semibold text-ink">
          {deleteT.title}
        </h2>
        <p id="delete-description" className="mt-2 text-sm text-muted">
          {deleteT.confirm.replace('{name}', product.name)}
        </p>

        {errorMessage && (
          <p role="alert" className="mt-3 text-sm text-danger-text">
            {errorMessage}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-line px-5 py-2 text-sm font-medium text-ink transition-colors hover:bg-cream"
          >
            {deleteT.cancel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isDeleting}
            className="rounded-full bg-danger-text px-5 py-2 text-sm font-medium text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isDeleting ? deleteT.deleting : deleteT.delete}
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteConfirmationModal