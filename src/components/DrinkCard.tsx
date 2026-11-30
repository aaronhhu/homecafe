import { useEffect, useRef, useState } from 'react'
import { groupsFor, type OptionGroup, type Product } from '../lib/menu'
import { formatCents, lineKey, MAX_QUANTITY, type CartLine } from '../lib/cart'

type Props = {
  product: Product
  onAdd: (line: CartLine) => void
}

type Selection = Record<number, number[]>

const defaultSelection = (groups: OptionGroup[]): Selection =>
  Object.fromEntries(
    groups.map((g) => [
      g.id,
      g.options
        .filter((o) => o.available)
        .slice(0, g.min_select)
        .map((o) => o.id),
    ]),
  )

export function DrinkCard({ product, onAdd }: Props) {
  const groups = groupsFor(product)
  const [open, setOpen] = useState(false)
  const [selection, setSelection] = useState<Selection>(() =>
    defaultSelection(groups),
  )
  const [quantity, setQuantity] = useState(1)
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const toggle = (group: OptionGroup, optionId: number) => {
    setSelection((prev) => {
      const current = prev[group.id] ?? []
      const picked = current.includes(optionId)
      let next: number[]
      if (group.max_select === 1) {
        next = picked && group.min_select === 0 ? [] : [optionId]
      } else if (picked) {
        next = current.filter((id) => id !== optionId)
      } else if (current.length < group.max_select) {
        next = [...current, optionId]
      } else {
        next = current
      }
      return { ...prev, [group.id]: next }
    })
  }

  const chosen = groups.flatMap((g) =>
    g.options.filter((o) => selection[g.id]?.includes(o.id)),
  )
  const unitPrice =
    product.base_price_cents + chosen.reduce((s, o) => s + o.price_cents, 0)
  const missing = groups.find(
    (g) => (selection[g.id]?.length ?? 0) < g.min_select,
  )

  const add = () => {
    const optionIds = chosen.map((o) => o.id)
    onAdd({
      key: lineKey(product.id, optionIds),
      product_id: product.id,
      product_name: product.name,
      option_ids: optionIds,
      option_names: chosen.map((o) => o.name),
      unit_price_cents: unitPrice,
      quantity,
    })
    setOpen(false)
    setSelection(defaultSelection(groups))
    setQuantity(1)
  }

  if (!product.available) {
    return (
      <li className="drink drink--soldout">
        <span className="drink__name">{product.name}</span>
        <span className="drink__price">Sold out</span>
      </li>
    )
  }

  return (
    <li className="drink">
      <button
        type="button"
        className="drink__header"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        <span className="drink__name">{product.name}</span>
        <span className="drink__price">
          {formatCents(product.base_price_cents)}
        </span>
      </button>

      <dialog
        ref={dialogRef}
        className="sheet"
        aria-labelledby={`p${product.id}-title`}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false)
        }}
      >
        <div className="sheet__inner">
          <div className="sheet__header">
            <h2 id={`p${product.id}-title`}>{product.name}</h2>
            <button
              type="button"
              className="sheet__close"
              onClick={() => setOpen(false)}
              aria-label="Close"
            >
              ×
            </button>
          </div>

          {groups.map((g) => (
            <fieldset key={g.id} className="group">
              <legend>
                {g.name}
                {g.min_select > 0 ? '' : ' (optional)'}
              </legend>
              {g.options.map((o) => (
                <label
                  key={o.id}
                  className={o.available ? 'option' : 'option option--off'}
                >
                  <input
                    type={g.max_select === 1 ? 'radio' : 'checkbox'}
                    name={`p${product.id}-g${g.id}`}
                    checked={selection[g.id]?.includes(o.id) ?? false}
                    disabled={!o.available}
                    onClick={() => toggle(g, o.id)}
                    readOnly
                  />
                  <span>{o.name}</span>
                  {o.price_cents > 0 && (
                    <span className="option__price">
                      +{formatCents(o.price_cents)}
                    </span>
                  )}
                </label>
              ))}
            </fieldset>
          ))}

          <div className="drink__actions">
            <div className="stepper">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Fewer"
              >
                −
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
                aria-label="More"
              >
                +
              </button>
            </div>
            <button
              type="button"
              className="primary"
              disabled={!!missing}
              onClick={add}
            >
              {missing
                ? `Choose a ${missing.name}`
                : `Add · ${formatCents(unitPrice * quantity)}`}
            </button>
          </div>
        </div>
      </dialog>
    </li>
  )
}
