export const tokenKey = 'subhook-access'

export function resetLinkFor(token: string) {
  return new URL(window.location.pathname + '#reset/' + token, window.location.origin).href
}

async function request(path: string, method = 'GET', data?: object) {
  const token = sessionStorage.getItem(tokenKey)
  const headers = new Headers()
  if (token) headers.set('Authorization', 'Bearer ' + token)
  if (data && !(data instanceof FormData)) headers.set('Content-Type', 'application/json')
  const body = data instanceof FormData ? data : data && JSON.stringify(data)
  const response = await fetch('/api' + path, { method, headers, body })
  if (!response.ok) {
    const result = await response.json().catch(() => ({})) as { message?: string }
    if (token && (response.status === 401 || response.status === 403 && result.message?.startsWith('Аккаунт заблокирован'))) {
      window.dispatchEvent(new CustomEvent('session-ended', { detail: result.message }))
    }
    throw new Error(result.message || 'Не удалось выполнить запрос')
  }
  return response
}

export async function api<T>(path: string, method?: string, data?: object): Promise<T> {
  const response = await request(path, method, data)
  return response.status === 204 ? undefined as T : response.json() as Promise<T>
}

export async function logo(id: number) {
  return URL.createObjectURL(await (await request('/services/' + id + '/logo')).blob())
}

export function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Не удалось выполнить запрос'
}


export async function allRows<T>(path: string) {
  const items: T[] = []
  const separator = path.includes('?') ? '&' : '?'
  for (let page = 1; ; page++) {
    const data = await api<import('./types').Page<T>>(path + separator + 'limit=50&page=' + page)
    items.push(...data.items)
    if (!data.items.length || items.length >= data.total) return items
  }
}
