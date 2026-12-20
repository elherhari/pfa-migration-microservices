
import { useEffect, useState } from 'react'
import axios from 'axios'
import GraphPrototype from './components/GraphPrototype'

export default function App() {
  const [status, setStatus] = useState('...')

  useEffect(() => {
    const controller = new AbortController()

    axios.get('/api/health', {
      signal: controller.signal,
    })
      .then(response => setStatus(response.data.status))
      .catch(error => {
        if (!axios.isCancel(error)) {
          setStatus('DOWN')
        }
      })

    return () => controller.abort()
  }, [])

  return (
    <main style={{ padding: 24, fontFamily: 'sans-serif' }}>
      <h1 style={{ fontSize: 30 }}>
        Plateforme de migration vers microservices
      </h1>

      <p>
        État du backend :{' '}
        <strong style={{
          color: status === 'UP' ? '#16a34a' : 'inherit',
        }}>
          {status}
        </strong>
      </p>

      <GraphPrototype />
    </main>
  )
}
