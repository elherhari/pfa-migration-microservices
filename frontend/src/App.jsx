import { useEffect, useState } from 'react'
import axios from 'axios'

export default function App() {
  const [status, setStatus] = useState('...')

  useEffect(() => {
    axios.get('/api/health')
      .then(r => setStatus(r.data.status))
      .catch(() => setStatus('DOWN'))
  }, [])

  return (
    <div style={{ padding: 40, fontFamily: 'sans-serif' }}>
      <h1>Plateforme de migration vers microservices</h1>
      <p>État du backend : <strong>{status}</strong></p>
    </div>
  )
}