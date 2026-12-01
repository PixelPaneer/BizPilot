import { useEffect, useId, useState } from 'react'
import { X } from 'lucide-react'
import { units, OTHER_CATEGORY } from '../data/products'
import { draftProductDefaults, draftProductName, draftQuantityLabel } from '../utils/stockEntry'
import { useLockBodyScroll } from '../utils/useLockBodyScroll'

const emptyForm = {
  name: '',
  category: '',
  customCategory: '',
  price: '',
  costPrice: '',
  unit: '',
  quantity: '',
  lowStockThreshold: '',
}

const inputClasses =
  'w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-forest focus:outline-none'

// "  fresh   snacks " -> "fresh snacks"
function cleanName(text) {
  return text.trim().replace(/\s+/g, ' ')
}

// Turns a saved product (numbers) into form values (text).
function productToForm(product) {
  return {
    name: product.name,
    category: product.category,
    customCategory: '',
    price: String(product.price),
    unit: product.unit,
    quantity: String(product.quantity),
    lowStockThreshold: String(product.lowStockThreshold),
  }
}

// Works out the final category name to save.
function resolveCategory(form, categories) {
  if (form.category !== OTHER_CATEGORY) return form.category

  const typed = cleanName(form.customCategory)
  // If it matches an existing category (ignoring letter case), reuse that spelling.
  const existing = [...categories, OTHER_CATEGORY].find(
    (name) => name.toLowerCase() === typed.toLowerCase(),
  )
  return existing ?? typed
}

// Turns a failed API call into messages for the form fields.
function apiErrorToFormErrors(error) {
  if (error?.code === 'DUPLICATE_PRODUCT') {
    return { name: 'A product with this name already exists.' }
  }
  if (error?.code === 'VALIDATION_ERROR' && Array.isArray(error.errors) && error.errors.length > 0) {
    const messages = {
      name: 'Enter a valid product name.',
      category: 'Please choose a category.',
      unit: 'Please choose a unit.',
      price: 'Enter a valid price (0 or more, up to 2 decimals).',
      costPrice: 'Enter a valid buying price (0 or more, up to 2 decimals).',
      quantity: 'Enter a valid quantity (0 or more, up to 3 decimals).',
      lowStockThreshold: 'Enter a valid threshold (0 or more, up to 3 decimals).',
    }
    const found = {}
    error.errors.forEach(({ field }) => {
      if (messages[field]) found[field] = messages[field]
    })
    if (Object.keys(found).length > 0) return found
  }
  return { form: error?.message || 'Something went wrong. Please try again.' }
}

// Returns an object of error messages. Empty object = everything is valid.
function validate(form) {
  const errors = {}

  if (!form.name.trim()) errors.name = 'Product name is required.'

  if (!form.category) {
    errors.category = 'Please choose a category.'
  } else if (form.category === OTHER_CATEGORY) {
    const typed = cleanName(form.customCategory)
    if (!typed) errors.customCategory = 'Enter a name for the new category.'
    else if (typed.length > 30) errors.customCategory = 'Keep the name under 30 characters.'
  }

  if (!form.unit) errors.unit = 'Please choose a unit.'

  const price = Number(form.price)
  if (form.price.trim() === '') {
    errors.price = 'Selling price is required.'
  } else if (!Number.isFinite(price) || price < 0) {
    errors.price = 'Enter a valid price (0 or more).'
  }

  if (form.costPrice && (!Number.isFinite(Number(form.costPrice)) || Number(form.costPrice) < 0)) {
    errors.costPrice = 'Enter a valid buying price (0 or more).'
  }

  if (!/^\d+$/.test(form.quantity.trim())) {
    errors.quantity = 'Enter a whole number (0 or more).'
  }
  if (!/^\d+$/.test(form.lowStockThreshold.trim())) {
    errors.lowStockThreshold = 'Enter a whole number (0 or more).'
  }

  return errors
}

function Field({ id, label, error, hint, className = '', children }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-danger-text">
          {error}
        </p>
      )}
    </div>
  )
}

function ProductFields({ form, errors, categories, handleChange, draft }) {
  const prefix = useId()
  const fieldId = (field) => `${prefix}-${field}`
  const listedCategories = categories.filter((name) => name !== OTHER_CATEGORY)

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field id={fieldId('name')} label="Product Name" error={errors.name} className="sm:col-span-2">
        <input
          id={fieldId('name')}
          name="name"
          type="text"
          value={form.name}
          onChange={handleChange}
          placeholder="e.g. Fresh Milk"
          aria-invalid={Boolean(errors.name)}
          className={inputClasses}
        />
      </Field>

      <Field id={fieldId('category')} label="Category" error={errors.category}>
        <select
          id={fieldId('category')}
          name="category"
          value={form.category}
          onChange={handleChange}
          aria-invalid={Boolean(errors.category)}
          className={inputClasses}
        >
          <option value="">Select category</option>
          {listedCategories.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
          <option value={OTHER_CATEGORY}>Other (add new category)</option>
        </select>
      </Field>

      <Field id={fieldId('unit')} label="Unit" error={errors.unit}>
        <select
          id={fieldId('unit')}
          name="unit"
          value={form.unit}
          onChange={handleChange}
          aria-invalid={Boolean(errors.unit)}
          className={inputClasses}
        >
          <option value="">Select unit</option>
          {units.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </Field>

      {/* Only appears when "Other" is chosen */}
      {form.category === OTHER_CATEGORY && (
        <Field
          id={fieldId('customCategory')}
          label="New Category Name"
          error={errors.customCategory}
          hint="This category will be added to your category list and filters."
          className="sm:col-span-2"
        >
          <input
            id={fieldId('customCategory')}
            name="customCategory"
            type="text"
            maxLength={30}
            value={form.customCategory}
            onChange={handleChange}
            placeholder="e.g. Snacks"
            autoFocus
            aria-invalid={Boolean(errors.customCategory)}
            className={inputClasses}
          />
        </Field>
      )}

      <Field id={fieldId('price')} label="Selling Price (₹)" error={errors.price}>
        <input
          id={fieldId('price')}
          name="price"
          type="number"
          min="0"
          step="0.01"
          value={form.price}
          onChange={handleChange}
          placeholder="e.g. 56"
          aria-invalid={Boolean(errors.price)}
          className={inputClasses}
        />
      </Field>


      {draft && (
        <Field id={fieldId('costPrice')} label="Buying Price (₹)" error={errors.costPrice}>
          <input
            id={fieldId('costPrice')}
            name="costPrice"
            type="number"
            min="0"
            step="0.01"
            value={form.costPrice}
            onChange={handleChange}
            aria-invalid={Boolean(errors.costPrice)}
            className={inputClasses}
          />
        </Field>
      )}

      <Field
        id={fieldId('quantity')}
        label={draft ? 'Opening Stock' : 'Available Quantity'}
        error={errors.quantity}
        hint={draft ? 'Enter stock already on hand before this transaction.' : undefined}
      >
        <input
          id={fieldId('quantity')}
          name="quantity"
          type="number"
          min="0"
          step="1"
          value={form.quantity}
          onChange={handleChange}
          placeholder="e.g. 120"
          aria-invalid={Boolean(errors.quantity)}
          className={inputClasses}
        />
      </Field>

      <Field
        id={fieldId('lowStockThreshold')}
        label="Low-Stock Threshold"
        error={errors.lowStockThreshold}
        hint="The product is marked Low Stock when its quantity is at or below this number."
        className="sm:col-span-2"
      >
        <input
          id={fieldId('lowStockThreshold')}
          name="lowStockThreshold"
          type="number"
          min="0"
          step="1"
          value={form.lowStockThreshold}
          onChange={handleChange}
          placeholder="e.g. 50"
          aria-invalid={Boolean(errors.lowStockThreshold)}
          className={inputClasses}
        />
      </Field>

    </div>
  )
}

const actionButton =
  'rounded-full border border-line px-5 py-2 text-sm font-medium text-ink hover:bg-cream disabled:opacity-60'
const submitButton =
  'rounded-full bg-forest px-5 py-2 text-sm font-medium text-white hover:bg-deep disabled:opacity-60'

function ProductFormModal({ product, draftProducts, categories = [], onSave, onClose }) {
  const isEditing = Boolean(product)
  const fromDraft = Boolean(draftProducts)
  const [rows, setRows] = useState(() =>
    draftProducts
      ? draftProducts.map((draft) => ({ draft, form: { ...emptyForm, ...draftProductDefaults(draft, units) } }))
      : [{ form: isEditing ? productToForm(product) : emptyForm }],
  )
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const titleId = useId()
  useLockBodyScroll(fromDraft)

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isSaving) onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isSaving, onClose])

  function handleChange(index, event) {
    const { name, value } = event.target
    setRows((current) =>
      current.map((row, position) =>
        position === index ? { ...row, form: { ...row.form, [name]: value } } : row,
      ),
    )
    setErrors((current) => ({ ...current, [index]: { ...current[index], [name]: undefined } }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSaving) return
    const addAll = event.nativeEvent.submitter?.value === 'all'
    const targets = rows
      .map((row, index) => ({ ...row, index }))
      .filter((row) => !row.saved && (addAll || row.index === 0))
    const names = new Set()
    const foundErrors = {}
    for (const { form, index } of targets) {
      const issues = validate(form)
      const normalized = cleanName(form.name).toLowerCase()
      if (names.has(normalized)) issues.name = 'This name is already in the batch. Add it once, then select it in the draft.'
      names.add(normalized)
      if (Object.keys(issues).length > 0) foundErrors[index] = issues
    }
    setErrors(foundErrors)
    if (Object.keys(foundErrors).length > 0) {
      document.querySelector(`[data-product-form-row="${Object.keys(foundErrors)[0]}"]`)?.scrollIntoView({ block: 'nearest' })
      return
    }

    setIsSaving(true)
    const failures = {}
    try {
      for (const { index, form, draft } of targets) {
        try {
          await onSave({
            name: cleanName(form.name),
            category: resolveCategory(form, categories),
            price: Number(form.price),
            unit: form.unit,
            quantity: Number(form.quantity),
            lowStockThreshold: Number(form.lowStockThreshold),
            ...(fromDraft && form.costPrice !== '' ? { costPrice: Number(form.costPrice) } : {}),
          }, draft)
          setRows((current) => current.map((row, position) => position === index ? { ...row, saved: true } : row))
        } catch (error) {
          failures[index] = apiErrorToFormErrors(error)
        }
      }
      setErrors(failures)
      if (fromDraft && Object.keys(failures).length === 0) onClose()
      if (Object.keys(failures).length > 0) {
        document.querySelector(`[data-product-form-row="${Object.keys(failures)[0]}"]`)?.scrollIntoView({ block: 'nearest' })
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-4"
      onMouseDown={(event) => {
        if (!isSaving && event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-xl ${fromDraft ? 'max-w-3xl' : 'max-w-lg'}`}
      >
        <div className="flex shrink-0 items-center justify-between px-6 pt-6">
          <h2 id={titleId} className="text-xl font-semibold text-ink">{isEditing ? 'Edit Product' : 'Add Product'}</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            disabled={isSaving}
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-sage-light hover:text-forest disabled:opacity-60"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-col">
          <div className="min-h-0 space-y-5 overflow-y-auto px-6 py-5">
            {rows.map(({ draft, form, saved }, index) => (
              <fieldset
                key={draft?.id ?? 'product'}
                data-product-form-row={index}
                disabled={isSaving || saved}
                className={fromDraft ? 'min-w-0 rounded-xl border border-line px-4 pb-4 pt-2' : 'min-w-0'}
              >
                {fromDraft && (
                  <>
                    <legend className="max-w-full break-words px-1 text-sm font-semibold text-ink">
                      {draftProductName(draft) || `Draft item ${index + 1}`}
                    </legend>
                    <p className="mb-3 text-xs text-muted">
                      {saved ? 'Added to Inventory' : [
                        draft.quantity && `${draft.mode === 'purchase' ? 'Purchase quantity' : draft.mode === 'sale' ? 'Sale quantity' : 'Draft quantity'}: ${draftQuantityLabel(draft)}`,
                        !draft.mode && draft.priceTouched && `Extracted rate ₹${draft.unitPrice}`,
                      ].filter(Boolean).join(' · ')}
                    </p>
                  </>
                )}
                <ProductFields
                  form={form}
                  errors={errors[index] ?? {}}
                  categories={categories}
                  draft={draft}
                  handleChange={(event) => handleChange(index, event)}
                />
                {errors[index]?.form && (
                  <p role="alert" className="mt-3 text-sm text-danger-text">{errors[index].form}</p>
                )}
              </fieldset>
            ))}
          </div>
          <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-line px-6 py-4">
            <button type="button" disabled={isSaving} onClick={onClose} className={actionButton}>Cancel</button>
            <button
              type="submit"
              value="single"
              disabled={isSaving || rows[0].saved}
              className={rows.length > 1 ? actionButton : submitButton}
            >
              {isSaving && rows.length === 1 ? 'Saving...' : isEditing ? 'Save Changes' : rows.length > 1 ? 'Add this product' : 'Add Product'}
            </button>
            {rows.length > 1 && (
              <button type="submit" value="all" disabled={isSaving} className={submitButton}>
                {isSaving ? 'Saving...' : 'Add all products'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}

export default ProductFormModal
