// Logic for the Update Stock page: the editable draft of a sale or a purchase.
// Kept free of React so it can be tested on its own (see stockEntry.test.js).

export const MAX_LINES = 100

export function availableEntryLines({ phase, lines }) {
  if (phase === 'saving') return 0
  if (phase === 'done' || isBlankList(lines)) return MAX_LINES
  return Math.max(0, MAX_LINES - lines.length)
}

export function getMoveBlockedReason(section) {
  if (section.phase === 'saving') return 'Wait for the other list to finish saving.'
  if (section.phase === 'done') return 'Choose “Record another” in the other list first.'
  if (!availableEntryLines(section)) {
    return 'Remove an item from the other list before moving this one.'
  }
  return ''
}

export function getDraftImportError(draft, sales, purchases) {
  for (const [name, lines, section] of [
    ['Sales', draft.sale, sales],
    ['Purchases', draft.purchase, purchases],
  ]) {
    if (lines.length === 0) continue
    if (section.phase === 'saving') {
      return `Wait for the ${name} list to finish saving, then try the import again.`
    }
    const room = availableEntryLines(section)
    if (lines.length > room) {
      return `The ${name} list has room for ${room} more, but this draft adds ${lines.length} items to it. Make room, then try the import again.`
    }
  }
  return ''
}

// A sale takes stock out and uses the selling price; a purchase brings stock in and uses the
// price paid to the supplier.
export const MODES = {
  sale: { label: 'Sale (stock out)', priceLabel: 'Selling price (₹)', path: '/sales' },
  purchase: { label: 'Purchase (stock in)', priceLabel: 'Buying price (₹)', path: '/purchases' },
}

export function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

export function emptyLine() {
  return { id: newId(), productId: '', quantity: '', unitPrice: '', priceTouched: false }
}

export function isUnmatchedDraftItem(line) {
  return !line.productId && (line.hint?.origin === 'photo' || line.hint?.origin === 'voice')
}

// Older extractors can return only the spoken phrase. For a simple kilo transaction,
// use the name only when the phrase agrees with the extracted quantity and unit.
function voiceProductName(line, text) {
  if (line.hint.unit?.trim().toLowerCase() !== 'kg') return ''
  const transaction = text?.trim().match(
    /^(\d+(?:\.\d+)?)\s+(?:kg|kilo)\s+([\p{L}\p{M}]+(?:[ -][\p{L}\p{M}]+)*?)\s+(?:bechi|becha|beche|bika|biki|bike|kharidi|khareedi|kharida|khareeda|kharide|khareede|kharid li|kharid liya|kharid liye)[.!?।]?$/iu,
  )
  if (!transaction || Number(transaction[1]) !== Number(line.quantity)) return ''
  const name = transaction[2]
  if (/\b(?:aur|and|rupaye|rupees|mein)\b/iu.test(name)) return ''
  return name[0].toUpperCase() + name.slice(1)
}

export function draftProductName(line) {
  const { productName, origin, text } = line.hint ?? {}
  const name = productName?.trim()
  if (name && name !== 'Unclear product') return name
  if (origin === 'voice') return voiceProductName(line, text)
  const description = origin === 'photo' ? text?.trim() : ''
  return description && description !== 'Unclear product' ? description : ''
}

export function draftQuantityLabel(line) {
  return line.quantity === '' ? '' : [line.quantity, line.hint?.unit].filter(Boolean).join(' ')
}

export function draftProductDefaults(line, units) {
  const unit = line.hint.unit?.trim().toLowerCase()
  const rate = line.priceTouched ? line.unitPrice : ''
  return {
    name: draftProductName(line),
    unit: units.find((value) => value.toLowerCase() === unit) ?? '',
    price: line.mode === 'sale' ? rate : '',
    costPrice: line.mode === 'purchase' ? rate : '',
    quantity: '0',
  }
}

// The price a line starts with when a product is picked (the owner can change it).
export function defaultPrice(product, mode) {
  if (!product) return ''
  const price = mode === 'purchase' ? (product.costPrice ?? product.price) : product.price
  return String(price)
}

function toNumber(text) {
  const trimmed = String(text ?? '').trim()
  return trimmed === '' ? NaN : Number(trimmed)
}

function decimalsOk(value, places) {
  const scaled = value * 10 ** places
  return Math.abs(scaled - Math.round(scaled)) < 1e-8
}

// quantity x price in rupees, calculated in whole paise so there are no floating point errors.
// Same rounding as the server (half up).
export function lineTotal(quantityText, unitPriceText) {
  const quantity = toNumber(quantityText)
  const price = toNumber(unitPriceText)
  if (!Number.isFinite(quantity) || !Number.isFinite(price)) return 0
  const paise = Math.floor((Math.round(quantity * 1000) * Math.round(price * 100) + 500) / 1000)
  return paise / 100
}

export function entryTotal(lines) {
  const paise = lines.reduce(
    (sum, line) => sum + Math.round(lineTotal(line.quantity, line.unitPrice) * 100),
    0,
  )
  return paise / 100
}

// Checks every line. Returns { errors, isValid } where errors is { [lineId]: { product,
// quantity, unitPrice } } holding a message for each field that has a problem.
export function validateLines(lines, productsById) {
  const errors = {}
  const seen = new Map()

  lines.forEach((line) => {
    const lineErrors = {}

    if (!line.productId || !productsById.has(line.productId)) {
      lineErrors.product = 'Choose a product.'
    } else if (seen.has(line.productId)) {
      lineErrors.product = 'This product is already in the list.'
    } else {
      seen.set(line.productId, line.id)
    }

    const quantity = toNumber(line.quantity)
    if (!Number.isFinite(quantity) || quantity <= 0) {
      lineErrors.quantity = 'Enter a quantity above 0.'
    } else if (!decimalsOk(quantity, 3)) {
      lineErrors.quantity = 'Use at most 3 decimal places.'
    }

    const price = toNumber(line.unitPrice)
    if (!Number.isFinite(price) || price < 0) {
      lineErrors.unitPrice = 'Enter a price (0 or more).'
    } else if (!decimalsOk(price, 2)) {
      lineErrors.unitPrice = 'Use at most 2 decimal places.'
    }

    if (Object.keys(lineErrors).length > 0) errors[line.id] = lineErrors
  })

  return { errors, isValid: Object.keys(errors).length === 0 && lines.length > 0 }
}

// Lines that ask for more than the recorded stock (only meaningful for a sale).
export function oversoldLines(lines, productsById) {
  return lines.filter((line) => {
    const product = productsById.get(line.productId)
    const quantity = toNumber(line.quantity)
    return product && Number.isFinite(quantity) && quantity > product.quantity
  })
}

// The request body for POST /sales or POST /purchases. `source` says how the list was made:
// typed by hand (MANUAL), read from a voice note (VOICE) or from a bill photo (OCR).
export function buildPayload({ mode, lines, idempotencyKey, allowOversell = false, source = 'MANUAL', priceReview }) {
  const payload = {
    idempotencyKey,
    source,
    lines: lines.map((line) => ({
      productId: line.productId,
      quantity: toNumber(line.quantity),
      unitPrice: toNumber(line.unitPrice),
    })),
  }
  if (mode === 'sale' && allowOversell) payload.allowOversell = true
  if (priceReview) payload.priceReview = priceReview
  return payload
}

// True while the list is still the single empty line it starts with.
export function isBlankList(lines) {
  return lines.every((line) => !line.productId && !line.quantity && !line.unitPrice)
}

// Turns the draft read from a voice note or a bill photo (POST /bills/extract) into editor lines,
// sorted by kind: { sale, purchase, unsure }. A note can mix both ("5 Maggi bika, Parle-G 50 aaye"),
// so every line carries its own kind (`type`, else the note's). A line whose kind nobody could tell goes
// to `unsure` for the owner to place; nothing is guessed. Within a list:
// - a product the server could not match clearly stays empty, with the words it came from and its
//   closest products kept in `hint` so the owner can pick one;
// - a price that was spoken or printed is kept (and marked as the owner's own), otherwise the catalog
//   price for that kind is used;
// - a product can appear once per entry, so a second line for the same product is left unmatched.
export function splitDraft(draft, products, origin) {
  const byId = new Map(products.map((product) => [product.id, product]))
  const buckets = { sale: [], purchase: [], unsure: [] }
  const used = { sale: new Set(), purchase: new Set(), unsure: new Set() }
  const kindOf = (type) => (type === 'SALE' ? 'sale' : type === 'PURCHASE' ? 'purchase' : null)

  for (const item of draft.lines) {
    const kind = kindOf(item.type) ?? kindOf(draft.type)
    const bucket = kind ?? 'unsure'

    const matched = item.matchedProductId ? byId.get(item.matchedProductId) : undefined
    const product = matched && !used[bucket].has(matched.id) ? matched : undefined
    if (product) used[bucket].add(product.id)

    const hasPrice = typeof item.price === 'number'
    const candidates = (item.candidates ?? [])
      .filter((candidate) => byId.has(candidate.productId))
      .map((candidate) => ({ productId: candidate.productId, name: byId.get(candidate.productId).name }))

    buckets[bucket].push({
      ...emptyLine(),
      productId: product ? product.id : '',
      quantity: item.quantity === null || item.quantity === undefined ? '' : String(item.quantity),
      // The catalog price depends on the kind, so a line of unknown kind has none until it is placed.
      unitPrice: hasPrice ? String(item.price) : kind ? defaultPrice(product, kind) : '',
      priceTouched: hasPrice,
      hint: { origin, text: item.rawText, unit: item.unit ?? null, productName: item.productName, candidates },
    })
  }

  return buckets
}

// A line the owner places in the Sales or Purchases list: it gets that list's catalog price unless
// a price was spoken or printed.
export function placeLine(line, product, mode) {
  const keepPrice = line.priceTouched && line.unitPrice !== ''
  return { ...line, unitPrice: keepPrice ? line.unitPrice : defaultPrice(product, mode) }
}
