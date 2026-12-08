import type { createUnauthenticatedClient } from '../client.js'

export type ApiClient = ReturnType<typeof createUnauthenticatedClient>

export class ApiOperationError extends Error {
  body: unknown
  response?: Response

  constructor(message: string, body: unknown, response?: Response) {
    super(message)
    this.name = 'ApiOperationError'
    this.body = body
    this.response = response
  }
}
