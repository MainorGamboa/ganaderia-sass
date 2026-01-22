import { supabase } from './client'
import type { AuthError } from '@supabase/supabase-js'

export interface AuthResult {
  success: boolean
  error?: string
}

/**
 * Sign up with email and password
 */
export async function signUp(email: string, password: string): Promise<AuthResult> {
  const { error } = await supabase.auth.signUp({
    email,
    password,
  })

  if (error) {
    return { success: false, error: getErrorMessage(error) }
  }

  return { success: true }
}

/**
 * Sign in with email and password
 */
export async function signInWithPassword(email: string, password: string): Promise<AuthResult> {
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return { success: false, error: getErrorMessage(error) }
  }

  return { success: true }
}

/**
 * Sign in with Magic Link (passwordless)
 */
export async function signInWithMagicLink(email: string): Promise<AuthResult> {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      // Redirect to the app after clicking the link
      emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
    },
  })

  if (error) {
    return { success: false, error: getErrorMessage(error) }
  }

  return { success: true }
}

/**
 * Sign out the current user
 */
export async function signOut(): Promise<AuthResult> {
  const { error } = await supabase.auth.signOut()

  if (error) {
    return { success: false, error: getErrorMessage(error) }
  }

  return { success: true }
}

/**
 * Reset password - sends a password reset email
 */
export async function resetPassword(email: string): Promise<AuthResult> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined,
  })

  if (error) {
    return { success: false, error: getErrorMessage(error) }
  }

  return { success: true }
}

/**
 * Update user password (for logged-in users)
 */
export async function updatePassword(newPassword: string): Promise<AuthResult> {
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  })

  if (error) {
    return { success: false, error: getErrorMessage(error) }
  }

  return { success: true }
}

/**
 * Get error message in Spanish
 */
function getErrorMessage(error: AuthError): string {
  switch (error.message) {
    case 'Invalid login credentials':
      return 'Credenciales invalidas'
    case 'Email not confirmed':
      return 'Por favor confirma tu correo electronico'
    case 'User already registered':
      return 'Este correo ya esta registrado'
    case 'Password should be at least 6 characters':
      return 'La contrasena debe tener al menos 6 caracteres'
    case 'Unable to validate email address: invalid format':
      return 'El formato del correo no es valido'
    case 'Email rate limit exceeded':
      return 'Demasiados intentos. Espera unos minutos'
    default:
      return error.message || 'Error desconocido'
  }
}
