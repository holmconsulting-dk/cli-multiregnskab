import { loginWithPassword, writeAuth, MfaRequiredError } from '@holmconsulting-dk/multiregnskab-api'
import { prompt, promptPassword } from '../../lib/prompt.js'

export async function login() {
  const username = await prompt('Username: ')
  const password = await promptPassword('Password: ')
  try {
    let auth
    try {
      auth = await loginWithPassword(username, password)
    } catch (e) {
      if (!(e instanceof MfaRequiredError)) throw e
      const extraAuth = await prompt('Verification code (e.g. from SMS): ')
      auth = await loginWithPassword(username, password, { extraAuth: extraAuth.trim() })
    }
    writeAuth(auth)
    console.log('Logged in successfully.')
  } catch (e) {
    console.error(e instanceof Error ? e.message : 'Login failed.')
    process.exit(1)
  }
}
