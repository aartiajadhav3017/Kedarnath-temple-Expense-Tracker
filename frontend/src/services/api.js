import axios from 'axios'
export const api = axios.create({ baseURL: '/api' })
api.interceptors.request.use(config => {
  const token = sessionStorage.getItem('temple-token')
  if (token) config.headers.Authorization = 'Bearer ' + token
  return config
})
api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && !error.config?.url?.startsWith('/auth/login') && error.response?.data?.error !== 'BAD_LOGIN') {
    sessionStorage.removeItem('temple-token')
    window.dispatchEvent(new Event('temple-signout'))
  }
  return Promise.reject(error)
})
export const errorCode = error => error.response?.data?.error || 'SERVER_ERROR'
export function readImage(file) {
  return new Promise((resolve, reject) => {
    if (file.size > 2 * 1024 * 1024 || !['image/png','image/jpeg','image/webp'].includes(file.type)) return reject('INVALID_IMAGE')
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject('INVALID_IMAGE')
    reader.readAsDataURL(file)
  })
}
