export function formId({ value }: { value: unknown }) {
  return typeof value === 'string' && /^[1-9]\d{0,9}$/.test(value) ? Number(value) : value;
}
