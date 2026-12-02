import { useState } from 'react'
import { apiRequest } from './apiClient'
import {
  MAX_LINES,
  MODES,
  availableEntryLines,
  buildPayload,
  defaultPrice,
  emptyLine,
  isBlankList,
  newId,
  validateLines,
} from './stockEntry'

function describeError(error) {
  if (error?.code === 'NOT_FOUND') {
    return 'One of these products no longer exists. Refresh the page and try again.'
  }
  if (error?.code === 'VALIDATION_ERROR') return 'Please check the quantities and prices.'
  return error?.message || 'Something went wrong. Please try again.'
}

// Everything one list on the Update Stock page needs: its lines, the checks, saving it as one sale
// (mode 'sale') or one purchase (mode 'purchase'), and undoing a sale. The page uses two of these, one
// for Sales and one for Purchases, so a note that mixes both can fill both lists at once.
// Nothing is saved until `submit` (the owner's Confirm).
export function useEntrySection({ mode, products, onRefresh }) {
  const [lines, setLines] = useState(() => [emptyLine()])
  // Sent with the request so a double click or a retry cannot record the same entry twice. It changes
  // whenever the draft changes, because the server returns the *first* result for a key.
  const [idempotencyKey, setIdempotencyKey] = useState(newId)
  const [phase, setPhase] = useState('editing') // 'editing' | 'saving' | 'done'
  const [showErrors, setShowErrors] = useState(false)
  const [formError, setFormError] = useState('')
  const [shortages, setShortages] = useState(null)
  const [catalogDifferences, setCatalogDifferences] = useState([])
  const [priceDecisions, setPriceDecisions] = useState({})
  const [result, setResult] = useState(null) // the saved sale or purchase
  const [undo, setUndo] = useState(null) // null | { reason, saving, error, voided }
  // How the list was made, sent with the entry: typed (MANUAL), spoken (VOICE) or a bill photo (OCR).
  const [source, setSource] = useState('MANUAL')

  const productsById = new Map(products.map((product) => [product.id, product]))
  const { errors, isValid } = validateLines(lines, productsById)
  const differencesById = new Map(catalogDifferences.map((item) => [item.productId, item]))
  const priceDifferences = lines.flatMap((line) => {
    const difference = differencesById.get(line.productId)
    const unitPrice = Number(line.unitPrice)
    if (!difference || line.unitPrice.trim() === '' || !Number.isFinite(unitPrice) || unitPrice === difference.catalogPrice) return []
    const approval = priceDecisions[line.productId]
    const action = approval?.unitPrice === unitPrice && approval.catalogPrice === difference.catalogPrice
      ? approval.action
      : null
    return [{ ...difference, lineId: line.id, unitPrice, action }]
  })
  const needsPriceReview = priceDifferences.some((difference) => !difference.action)

  function changeDraft(updateLines) {
    setLines(updateLines)
    setIdempotencyKey(newId())
    setFormError('')
    setShortages(null)
  }

  function cancelPriceReview() {
    setCatalogDifferences([])
    setPriceDecisions({})
  }

  function clearPriceDecision(lineId) {
    const productId = lines.find((line) => line.id === lineId)?.productId
    if (!productId) return
    setPriceDecisions((current) => {
      if (!Object.hasOwn(current, productId)) return current
      const remaining = { ...current }
      delete remaining[productId]
      return remaining
    })
  }

  function reset() {
    setLines([emptyLine()])
    setSource('MANUAL')
    setIdempotencyKey(newId())
    setPhase('editing')
    setShowErrors(false)
    setFormError('')
    setShortages(null)
    cancelPriceReview()
    setResult(null)
    setUndo(null)
  }

  function selectProduct(lineId, productId, createdProduct) {
    clearPriceDecision(lineId)
    const product = createdProduct ?? productsById.get(productId)
    changeDraft((current) =>
      current.map((line) => {
        if (line.id !== lineId || (createdProduct && line.productId)) return line
        // A price that was typed, spoken or printed on the bill stays when the product is chosen.
        const keepPrice = line.priceTouched && line.unitPrice !== ''
        return {
          ...line,
          productId,
          unitPrice: keepPrice ? line.unitPrice : defaultPrice(product, mode),
          priceTouched: keepPrice,
        }
      }),
    )
  }

  function updateField(lineId, field, value) {
    if (field === 'unitPrice') clearPriceDecision(lineId)
    changeDraft((current) =>
      current.map((line) =>
        line.id === lineId
          ? { ...line, [field]: value, priceTouched: line.priceTouched || field === 'unitPrice' }
          : line,
      ),
    )
  }

  function addLine() {
    if (lines.length >= MAX_LINES) return
    changeDraft((current) => [...current, emptyLine()])
  }

  function removeLine(lineId) {
    clearPriceDecision(lineId)
    changeDraft((current) =>
      current.length === 1 ? [emptyLine()] : current.filter((line) => line.id !== lineId),
    )
  }

  // Lines read from a voice note or a bill photo (`origin` is 'voice' or 'photo'), or moved here from
  // the other list (`origin` is null for a line that was typed, which leaves how the list was made as it
  // is). A saved list is started afresh; an empty list is replaced; otherwise the new lines go after the
  // existing ones.
  function addLines(incoming, origin) {
    if (incoming.length === 0 || incoming.length > availableEntryLines({ phase, lines })) return false
    if (origin) setSource(origin === 'voice' ? 'VOICE' : 'OCR')
    setShowErrors(false)
    if (phase === 'done') {
      cancelPriceReview()
      setPhase('editing')
      setResult(null)
      setUndo(null)
      changeDraft(() => incoming)
      return true
    }
    changeDraft((current) =>
      isBlankList(current) ? incoming : [...current, ...incoming],
    )
    return true
  }

  async function submit(allowOversell = false) {
    setShowErrors(true)
    if (!isValid || needsPriceReview || phase !== 'editing') return

    const prices = priceDifferences.map(({ productId, catalogPrice, action }) => ({ productId, catalogPrice, action }))

    setPhase('saving')
    setFormError('')
    setShortages(null)
    try {
      const data = await apiRequest(MODES[mode].path, {
        method: 'POST',
        body: buildPayload({ mode, lines, idempotencyKey, allowOversell, source, priceReview: { prices } }),
      })
      setResult(data)
      setPhase('done')
      onRefresh().catch((error) => console.error('Unable to refresh products.', error))
    } catch (error) {
      setPhase('editing')
      if (error.code === 'SALE_PRICE_REVIEW_REQUIRED' || error.code === 'PURCHASE_PRICE_REVIEW_REQUIRED') {
        setCatalogDifferences(error.errors)
      } else if (error.code === 'INSUFFICIENT_STOCK') setShortages(error.errors)
      else setFormError(describeError(error))
    }
  }

  function confirmPrice({ productId, catalogPrice, unitPrice }, action) {
    setPriceDecisions((current) => ({ ...current, [productId]: { catalogPrice, unitPrice, action } }))
  }

  async function voidSale() {
    const reason = undo.reason.trim()
    if (reason.length < 3 || reason.length > 200) {
      setUndo({ ...undo, error: 'Give a reason of 3 to 200 characters.' })
      return
    }
    setUndo({ ...undo, saving: true, error: '' })
    try {
      const data = await apiRequest(`/sales/${result.saleId}/void`, {
        method: 'POST',
        body: { reason },
      })
      setUndo({ ...undo, saving: false, error: '', voided: data })
      onRefresh().catch((error) => console.error('Unable to refresh products.', error))
    } catch (error) {
      setUndo({ ...undo, saving: false, error: describeError(error) })
    }
  }

  return {
    mode,
    lines,
    errors,
    isValid,
    phase,
    showErrors,
    formError,
    shortages,
    priceDifferences,
    needsPriceReview,
    result,
    undo,
    source,
    productsById,
    setShortages,
    setUndo,
    selectProduct,
    updateField,
    addLine,
    removeLine,
    addLines,
    reset,
    submit,
    confirmPrice,
    editPrice: clearPriceDecision,
    cancelPriceReview,
    voidSale,
  }
}
