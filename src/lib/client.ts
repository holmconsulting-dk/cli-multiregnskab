import { createClient, readAuth, writeAuth } from '../api/index.js'

let client: ReturnType<typeof createClient> | undefined

export function getClient() {
  if (!client) {
    client = createClient({
      getAuth: readAuth,
      onAuthUpdated: writeAuth,
    })
  }
  return client
}
