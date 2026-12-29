import { useEffect, useState } from 'react'
import { asset } from '../site'
import type { AboutContent } from './types'
import { isAboutContent } from './validate'

type State = { content: AboutContent; error?: undefined } | { content?: undefined; error?: string }

export function useAboutContent(): State {
  const [state, setState] = useState<State>({})
  useEffect(() => {
    let active = true
    fetch(asset('content/about.json'), { cache: 'no-cache' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data: unknown) => {
        if (!isAboutContent(data)) throw new Error('about.json is not in the expected shape')
        if (active) setState({ content: data })
      })
      .catch((error: Error) => active && setState({ error: error.message }))
    return () => {
      active = false
    }
  }, [])
  return state
}
