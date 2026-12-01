import { useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import EntrySection from './EntrySection'
import ReadInputPanel from './ReadInputPanel'
import { formatCurrency } from '../../utils/inventoryUtils'
import {
  availableEntryLines,
  draftProductName,
  draftQuantityLabel,
  getDraftImportError,
  getMoveBlockedReason,
  isUnmatchedDraftItem,
  placeLine,
  splitDraft,
} from '../../utils/stockEntry'
import { useEntrySection } from '../../utils/useEntrySection'

const cardClasses = 'rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6'
const primaryButton =
  'rounded-full bg-forest px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-deep disabled:cursor-not-allowed disabled:opacity-60'
const choiceButton =
  'rounded-full border border-forest px-3 py-1 text-xs font-medium text-forest transition-colors hover:bg-sage-light disabled:cursor-not-allowed disabled:opacity-60'

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`
const unmatchedWarning = (name) => `“${name}” could not be matched to a product.`

// Update Stock: two lists on one page, Sales (stock goes down) on top and Purchases (stock goes up)
// below it. Type items into either list, or read a voice note or a bill photo: a note that mixes both
// ("5 Maggi bika, Parle-G 50 aaye") fills both lists at once. Each list has its own total and Confirm,
// and nothing is saved until Confirm.
function UpdateStockPage({ products, isLoading, loadError, onRefresh, onNavigate, onAddDraftProducts }) {
  const sales = useEntrySection({ mode: 'sale', products, onRefresh })
  const purchases = useEntrySection({ mode: 'purchase', products, onRefresh })
  // Lines read from a note or bill whose kind (sale or purchase) could not be told. Nothing is guessed:
  // the owner puts each one in a list.
  const [unsure, setUnsure] = useState([])
  const [draftWarnings, setDraftWarnings] = useState([])
  const [draftNote, setDraftNote] = useState('')
  const draftItems = [
    ...(sales.phase === 'editing' ? sales.lines.map((line) => ({ ...line, mode: 'sale' })) : []),
    ...(purchases.phase === 'editing' ? purchases.lines.map((line) => ({ ...line, mode: 'purchase' })) : []),
    ...unsure,
  ].filter(isUnmatchedDraftItem)
  const reviewItems = onAddDraftProducts ? draftItems.filter((line) => line.mode) : []
  const reviewWarnings = new Set(onAddDraftProducts ? draftItems.map((line) => unmatchedWarning(line.hint.text)) : [])
  const unresolvedDescriptions = new Set(
    [...sales.lines, ...purchases.lines, ...unsure]
      .filter((line) => !line.productId && line.hint)
      .map((line) => unmatchedWarning(line.hint.text)),
  )
  const visibleWarnings = draftWarnings.filter(
    (warning) => !reviewWarnings.has(warning) &&
      (!warning.endsWith('could not be matched to a product.') || unresolvedDescriptions.has(warning)),
  )

  function addDraftProduct(lineId) {
    const selected = draftItems.find((line) => line.id === lineId)
    if (!selected) return

    onAddDraftProducts([selected, ...draftItems.filter((line) => line.id !== lineId)], (line, product) => {
      if (line.mode) {
        const section = line.mode === 'sale' ? sales : purchases
        section.selectProduct(line.id, product.id, product)
      } else {
        setUnsure((current) => current.map((item) =>
          item.id === line.id && !item.productId ? { ...item, productId: product.id } : item,
        ))
      }
    })
  }

  function applyDraft(draft, origin) {
    const found = splitDraft(draft, products, origin)
    const error = getDraftImportError(found, sales, purchases)
    if (error) throw new Error(error)

    sales.addLines(found.sale, origin)
    purchases.addLines(found.purchase, origin)
    setUnsure((current) => [...current, ...found.unsure])
    setDraftWarnings(draft.warnings)

    const parts = [
      found.sale.length > 0 && plural(found.sale.length, 'sale item'),
      found.purchase.length > 0 && plural(found.purchase.length, 'purchase item'),
      found.unsure.length > 0 && `${plural(found.unsure.length, 'item')} to place`,
    ].filter(Boolean)
    const from = origin === 'voice' ? 'your voice note' : 'your bill'
    setDraftNote(
      parts.length > 0 ? `Read ${parts.join(', ')} from ${from}. Check each list before you confirm.` : '',
    )
  }

  function place(line, mode) {
    const section = mode === 'sale' ? sales : purchases
    const product = products.find((candidate) => candidate.id === line.productId)
    if (section.addLines([placeLine(line, product, mode)], line.hint?.origin ?? 'voice')) {
      setUnsure((current) => current.filter((item) => item.id !== line.id))
    }
  }

  // Takes a line out of one list and puts it in the other, for a bill or note that was put in the wrong
  // one. It gets the other list's catalog price unless a price was typed, spoken or printed for it.
  function move(line, from) {
    const to = from === sales ? purchases : sales
    if (from.phase !== 'editing' || getMoveBlockedReason(to)) return

    const product = to.productsById.get(line.productId)
    if (to.addLines([placeLine(line, product, to.mode)], line.hint?.origin ?? null)) {
      from.removeLine(line.id)
    }
  }

  if (isLoading) {
    return <p className={`${cardClasses} text-sm text-muted`}>Loading your products...</p>
  }
  if (loadError) {
    return (
      <p className={`${cardClasses} text-sm text-danger-text`}>
        Could not load your products: {loadError}
      </p>
    )
  }
  return (
    <div className="space-y-5">
      <section aria-label="Add items" className={cardClasses}>
        {products.length === 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted">Scan a bill or use a voice note to add your first products.</p>
            <button type="button" onClick={() => onNavigate('inventory')} className={primaryButton}>
              Go to Inventory
            </button>
          </div>
        )}
        <ReadInputPanel
          disabled={sales.phase === 'saving' || purchases.phase === 'saving'}
          onDraft={applyDraft}
        />

        {draftNote && (
          <p role="status" className="mt-4 text-sm font-medium text-ink">
            {draftNote}
          </p>
        )}

        {unsure.length > 0 && (
          <div className="mt-4 rounded-xl border border-warn-bar bg-warn-bg p-4 text-sm text-warn-text">
            <p className="flex items-center gap-2 font-semibold">
              <TriangleAlert size={16} aria-hidden="true" />
              Is this a sale or a purchase?
            </p>
            <p className="mt-1">
              These items did not say whether stock came in or went out. Choose where each one belongs.
            </p>
            <ul className="mt-3 space-y-2">
              {unsure.map((line) => {
                const product = products.find((candidate) => candidate.id === line.productId)
                return (
                  <li
                    key={line.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/70 px-3 py-2"
                  >
                    <span className="text-ink">
                      <span className="font-medium">{product?.name || draftProductName(line) || 'Unmatched item'}</span>
                      {line.quantity !== '' && ` × ${draftQuantityLabel(line)}`}
                      {line.unitPrice !== '' && ` at ${formatCurrency(Number(line.unitPrice))}`}
                      {line.hint?.text && (
                        <span className="ml-2 text-xs text-muted">
                          {line.hint.origin === 'voice' ? 'Heard' : 'Read'}: “{line.hint.text}”
                        </span>
                      )}
                    </span>
                    <span className="flex gap-2">
                      {onAddDraftProducts && isUnmatchedDraftItem(line) && (
                        <button type="button" onClick={() => addDraftProduct(line.id)} className={choiceButton}>
                          Add this product
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!availableEntryLines(sales)}
                        onClick={() => place(line, 'sale')}
                        className={choiceButton}
                      >
                        Sale
                      </button>
                      <button
                        type="button"
                        disabled={!availableEntryLines(purchases)}
                        onClick={() => place(line, 'purchase')}
                        className={choiceButton}
                      >
                        Purchase
                      </button>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {(visibleWarnings.length > 0 || reviewItems.length > 0) && (
          <div aria-label="Bill and voice review" className="mt-4 rounded-xl border border-warn-bar bg-warn-bg p-4 text-sm text-warn-text">
            <p className="flex items-center gap-2 font-semibold">
              <TriangleAlert size={16} aria-hidden="true" />
              Check every line before you confirm
            </p>
            {visibleWarnings.length > 0 && (
              <ul role="status" className="mt-2 list-disc space-y-1 pl-5">
                {visibleWarnings.map((warning, index) => (
                  <li key={`${index}-${warning}`}>{warning}</li>
                ))}
              </ul>
            )}
            {reviewItems.length > 0 && (
              <ul className="mt-2 space-y-2">
                {reviewItems.map((line) => {
                  const name = draftProductName(line)
                  const heard = line.hint.origin === 'voice' ? line.hint.text?.trim() : ''
                  const quantity = draftQuantityLabel(line)
                  return (
                    <li key={line.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/70 px-3 py-2">
                      <div className="min-w-0 break-words">
                        <span>{name ? unmatchedWarning(name) : 'Choose or add a product for this item.'}</span>
                        {!name && heard && <span className="block text-xs">Heard: “{heard}”</span>}
                        {quantity && <span className="block text-xs">Quantity: {quantity}</span>}
                      </div>
                      <button
                        type="button"
                        aria-label={name ? `Add this product: ${name}` : undefined}
                        onClick={() => addDraftProduct(line.id)}
                        className={choiceButton}
                      >
                        Add this product
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </section>

      <EntrySection
        section={sales}
        products={products}
        onNavigate={onNavigate}
        onMove={(line) => move(line, sales)}
        onAddDraftProduct={onAddDraftProducts && addDraftProduct}
        moveBlockedReason={getMoveBlockedReason(purchases)}
      />
      <EntrySection
        section={purchases}
        products={products}
        onNavigate={onNavigate}
        onMove={(line) => move(line, purchases)}
        onAddDraftProduct={onAddDraftProducts && addDraftProduct}
        moveBlockedReason={getMoveBlockedReason(sales)}
      />
    </div>
  )
}

export default UpdateStockPage
