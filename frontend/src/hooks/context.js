import { createContext, useContext, useEffect, useState } from 'react'
import { api, errorCode } from '../services/api.js'
export const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)
export function useData(url, query, version = 0) {
  const key = JSON.stringify(query || {})
  const [result, setResult] = useState({})
  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    api.get(url, { params: JSON.parse(key), signal: controller.signal }).then(response => {
      if (!controller.signal.aborted) setResult({ url, key, version, data: response.data })
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ url, key, version, error: errorCode(error) })
    })
    return () => controller.abort()
  }, [url, key, version])
  return result.url === url && result.key === key && result.version === version ? result : {}
}
