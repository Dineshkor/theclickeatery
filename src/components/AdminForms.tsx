// The "Add dish", "Add category" and "Edit price" forms on the staff page.

import { useId, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera } from 'lucide-react';
import { formatINR } from '../domain/pricing';
import type { Category, MenuItem } from '../domain/types';
import { PHOTO_ERROR, resizePhoto } from './resizePhoto';

const fieldClass = 'mt-1.5 block min-h-12 w-full rounded-2xl border border-line bg-card px-4 text-base text-ink';
const labelClass = 'block text-sm font-bold text-ink';
const NEW_CATEGORY = 'new';

/** Saves a change. Resolves to an error message, or null when it worked. */
export type Save = (body: Record<string, unknown>, done: string) => Promise<string | null>;

function useSave(save: Save) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(body: Record<string, unknown>, done: string) {
    setError('');
    setSaving(true);
    const problem = await save(body, done);
    setSaving(false);
    if (problem !== null) setError(problem);
  }

  return { error, setError, saving, submit };
}

function Footer({ error, saving, label }: { error: string; saving: boolean; label: string }) {
  return (
    <>
      {error !== '' && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={saving}
        className="min-h-12 w-full cursor-pointer rounded-full bg-coral text-sm font-bold text-white hover:bg-coral-hover disabled:cursor-wait disabled:opacity-60"
      >
        {saving ? 'Saving…' : label}
      </button>
    </>
  );
}

export function AddDishForm({ menu, save }: { menu: Category[]; save: Save }) {
  const id = useId();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [place, setPlace] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [dietary, setDietary] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState('');
  const [preparing, setPreparing] = useState(false);
  const { error, setError, saving, submit } = useSave(save);

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Cleared so that choosing the same file again still counts as a change.
    event.target.value = '';
    if (!file) return;
    setError('');
    setPreparing(true);
    try {
      setPhoto(await resizePhoto(file));
    } catch {
      setError(PHOTO_ERROR);
    }
    setPreparing(false);
  }

  // A category with subcategories takes dishes in one of them.
  const places = menu.flatMap((category) =>
    category.subcategories?.length
      ? category.subcategories.map((sub) => ({
          value: `${category.id}/${sub.id}`,
          label: `${category.name} › ${sub.name}`,
        }))
      : [{ value: category.id, label: category.name }],
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const dishName = name.trim();
    const amount = Number(price);
    const taken = menu
      .flatMap((c) => [...(c.items ?? []), ...(c.subcategories ?? []).flatMap((s) => s.items)])
      .some((item) => item.name.toLowerCase() === dishName.toLowerCase());

    if (dishName === '') return setError('Enter the dish name.');
    if (taken) return setError('A dish with this name already exists.');
    if (!/^\d+$/.test(price) || amount < 1 || amount > 100000) return setError('Enter the price in rupees.');
    if (place === '') return setError('Choose a category.');
    if (place === NEW_CATEGORY && newCategory.trim() === '') return setError('Enter the new category name.');
    if (dietary === '') return setError('Choose veg or non-veg.');

    const [categoryId, subcategoryId] = place.split('/');
    void submit(
      {
        action: 'add-dish',
        name: dishName,
        price: amount,
        dietary,
        description: description.trim(),
        ...(photo !== '' && { photo }),
        ...(place === NEW_CATEGORY ? { newCategory: newCategory.trim() } : { categoryId, subcategoryId }),
      },
      `Added ${dishName}. Customers see it within about 20 seconds.`,
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor={`${id}-name`} className={labelClass}>
          Dish name
        </label>
        <input id={`${id}-name`} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} />
      </div>
      <div>
        <label htmlFor={`${id}-price`} className={labelClass}>
          Price (₹)
        </label>
        <input
          id={`${id}-price`}
          inputMode="numeric"
          maxLength={6}
          value={price}
          onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))}
          className={fieldClass}
        />
      </div>
      <div>
        <label htmlFor={`${id}-place`} className={labelClass}>
          Category
        </label>
        <select id={`${id}-place`} value={place} onChange={(e) => setPlace(e.target.value)} className={fieldClass}>
          <option value="">Choose a category</option>
          <option value={NEW_CATEGORY}>+ New category</option>
          {places.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      {place === NEW_CATEGORY && (
        <div>
          <label htmlFor={`${id}-category`} className={labelClass}>
            New category name
          </label>
          <input
            id={`${id}-category`}
            maxLength={40}
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className={fieldClass}
          />
        </div>
      )}
      <fieldset>
        <legend className={labelClass}>Type</legend>
        <div className="mt-1.5 flex gap-2">
          {[
            ['veg', 'Veg'],
            ['non-veg', 'Non-veg'],
          ].map(([value, label]) => (
            <label
              key={value}
              className="flex min-h-12 flex-1 cursor-pointer items-center gap-2 rounded-2xl border border-line bg-card px-4 text-sm font-semibold text-ink"
            >
              <input
                type="radio"
                name={`${id}-dietary`}
                value={value}
                checked={dietary === value}
                onChange={() => setDietary(value)}
                className="size-4 accent-coral"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor={`${id}-description`} className={labelClass}>
          Description <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id={`${id}-description`}
          rows={2}
          maxLength={200}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={`${fieldClass} py-2.5`}
        />
      </div>
      <div>
        <p className={labelClass}>
          Photo <span className="font-normal text-muted">(optional)</span>
        </p>
        <div className="mt-1.5 flex items-center gap-3">
          {photo !== '' && (
            <img src={photo} alt="Chosen dish photo" className="size-20 shrink-0 rounded-2xl object-cover" />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl border border-line bg-card px-4 text-sm font-bold text-ink focus-within:ring-2 focus-within:ring-coral">
              <Camera aria-hidden="true" className="size-4 text-coral" />
              {preparing ? 'Preparing photo…' : photo === '' ? 'Choose photo' : 'Change photo'}
              <input type="file" accept="image/*" onChange={choosePhoto} className="sr-only" />
            </label>
            {photo !== '' && (
              <button
                type="button"
                onClick={() => setPhoto('')}
                className="min-h-11 cursor-pointer px-2 text-sm font-bold text-danger underline"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      </div>
      <Footer error={error} saving={saving || preparing} label="Save dish" />
    </form>
  );
}

/** `original` is the same dish at its menu price, before any change from this page. */
export function EditPriceForm({ item, original, save }: { item: MenuItem; original: MenuItem; save: Save }) {
  const id = useId();
  const variants = item.variants ?? [];
  // A dish has either one price, or a price for each variant (such as Veg and Chicken).
  const fields =
    variants.length > 0 && variants.every((v) => v.price !== undefined)
      ? variants.map((v) => ({
          variantId: v.id as string | undefined,
          label: `${v.name} price (₹)`,
          current: v.price!,
          menuPrice: original.variants?.find((o) => o.id === v.id)?.price ?? v.price!,
        }))
      : [
          {
            variantId: undefined,
            label: 'Price (₹)',
            current: item.basePrice ?? 0,
            menuPrice: original.basePrice ?? 0,
          },
        ];
  const [values, setValues] = useState(() => fields.map((f) => String(f.current)));
  const { error, setError, saving, submit } = useSave(save);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amounts = values.map(Number);
    if (values.some((v) => !/^\d+$/.test(v)) || amounts.some((a) => a < 1 || a > 100000)) {
      return setError('Enter the price in rupees.');
    }
    void submit(
      {
        action: 'set-price',
        itemId: item.id,
        changes: fields.map(({ variantId, menuPrice }, i) => ({
          variantId,
          price: amounts[i] === menuPrice ? null : amounts[i],
        })),
      },
      `Price saved for ${item.name}. Customers see it within about 20 seconds.`,
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      {fields.map((field, i) => (
        <div key={field.label}>
          <label htmlFor={`${id}-${i}`} className={labelClass}>
            {field.label}
          </label>
          <input
            id={`${id}-${i}`}
            inputMode="numeric"
            maxLength={6}
            value={values[i]}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '');
              setValues((previous) => previous.map((v, j) => (j === i ? digits : v)));
            }}
            className={fieldClass}
          />
          {field.current !== field.menuPrice && (
            <p className="mt-1 text-xs text-muted">Menu price: {formatINR(field.menuPrice)}</p>
          )}
        </div>
      ))}
      <Footer error={error} saving={saving} label="Save price" />
    </form>
  );
}

export function AddCategoryForm({ menu, save }: { menu: Category[]; save: Save }) {
  const id = useId();
  const [name, setName] = useState('');
  const { error, setError, saving, submit } = useSave(save);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const category = name.trim();
    if (category === '') return setError('Enter the category name.');
    if (menu.some((c) => c.name.toLowerCase() === category.toLowerCase())) {
      return setError('That name is already used.');
    }
    void submit(
      { action: 'add-category', name: category },
      `Added ${category}. Customers see it once it has a dish.`,
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor={id} className={labelClass}>
          Category name
        </label>
        <input id={id} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} />
      </div>
      <Footer error={error} saving={saving} label="Save category" />
    </form>
  );
}
