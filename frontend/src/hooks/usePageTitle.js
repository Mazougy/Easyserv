import { useEffect } from 'react'

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | EasyServ` : 'EasyServ | Local Services Made Easy'
  }, [title])
}
