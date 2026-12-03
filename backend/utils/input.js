export function fail(code, status = 400) { throw Object.assign(new Error(code), { status }) }
export function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail('INVALID_DATE')
  const result = new Date(value)
  if (!Number.isFinite(+result) || result.toISOString().slice(0, 10) !== value) fail('INVALID_DATE')
  return result
}
export const day = (value = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(value)
export function money(value, min = 0) {
  if (!['string','number'].includes(typeof value) || !/^\d+(\.\d{1,2})?$/.test(String(value)) || Number(value) < min || Number(value) > 1e9) fail('INVALID_AMOUNT')
  return Number(value)
}
export function image(value) {
  if (!value) return ''
  if (typeof value !== 'string' || value.length > 2800000 || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) fail('INVALID_IMAGE')
  return value
}
export function str(value, max = 300) {
  if (typeof value !== 'string' || value.trim().length > max) fail('INVALID_INPUT')
  return value.trim()
}
