'use client'

import { useState, useEffect, useCallback } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase/client'
import {
  signInWithPassword,
  signInWithMagicLink,
  signUp,
  signOut as authSignOut,
} from '@/lib/supabase/auth'
import type { DbUsuario, DbFinca } from '@/lib/supabase/types'

interface AuthState {
  user: User | null
  session: Session | null
  usuario: DbUsuario | null
  finca: DbFinca | null
  loading: boolean
  initialized: boolean
}

interface UseAuthReturn extends AuthState {
  signInWithEmail: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  signInWithLink: (email: string) => Promise<{ success: boolean; error?: string }>
  signUpWithEmail: (email: string, password: string, nombre: string, fincaId: string) => Promise<{ success: boolean; error?: string }>
  signOut: () => Promise<void>
  isOwner: boolean
}

export function useAuth(): UseAuthReturn {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    usuario: null,
    finca: null,
    loading: true,
    initialized: false,
  })

  // Load usuario and finca data after auth
  const loadUserData = useCallback(async (userId: string) => {
    try {
      // Get usuario record linked to auth user
      const { data: usuario, error: usuarioError } = await supabase
        .from('usuarios')
        .select('*')
        .eq('auth_user_id', userId)
        .single()

      if (usuarioError || !usuario) {
        console.error('No usuario found for auth user:', usuarioError)
        return
      }

      // Get finca data
      const { data: finca, error: fincaError } = await supabase
        .from('fincas')
        .select('*')
        .eq('id', usuario.finca_id)
        .single()

      if (fincaError) {
        console.error('Error loading finca:', fincaError)
      }

      setState(prev => ({
        ...prev,
        usuario,
        finca: finca || null,
      }))
    } catch (error) {
      console.error('Error loading user data:', error)
    }
  }, [])

  // Initialize auth state
  useEffect(() => {
    let mounted = true

    const initAuth = async () => {
      try {
        // Get current session
        const { data: { session } } = await supabase.auth.getSession()

        if (mounted) {
          setState(prev => ({
            ...prev,
            user: session?.user ?? null,
            session,
            loading: false,
            initialized: true,
          }))

          // Load user data if authenticated
          if (session?.user) {
            await loadUserData(session.user.id)
          }
        }
      } catch (error) {
        console.error('Error initializing auth:', error)
        if (mounted) {
          setState(prev => ({
            ...prev,
            loading: false,
            initialized: true,
          }))
        }
      }
    }

    initAuth()

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (mounted) {
          setState(prev => ({
            ...prev,
            user: session?.user ?? null,
            session,
            loading: false,
          }))

          if (event === 'SIGNED_IN' && session?.user) {
            await loadUserData(session.user.id)
          } else if (event === 'SIGNED_OUT') {
            setState(prev => ({
              ...prev,
              usuario: null,
              finca: null,
            }))
          }
        }
      }
    )

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [loadUserData])

  // Sign in with email/password
  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setState(prev => ({ ...prev, loading: true }))
    const result = await signInWithPassword(email, password)
    setState(prev => ({ ...prev, loading: false }))
    return result
  }, [])

  // Sign in with magic link
  const signInWithLink = useCallback(async (email: string) => {
    setState(prev => ({ ...prev, loading: true }))
    const result = await signInWithMagicLink(email)
    setState(prev => ({ ...prev, loading: false }))
    return result
  }, [])

  // Sign up with email/password and create usuario record
  const signUpWithEmail = useCallback(async (
    email: string,
    password: string,
    nombre: string,
    fincaId: string
  ) => {
    setState(prev => ({ ...prev, loading: true }))
    
    // First create the auth user
    const result = await signUp(email, password)
    
    if (!result.success) {
      setState(prev => ({ ...prev, loading: false }))
      return result
    }

    // Get the newly created user
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      setState(prev => ({ ...prev, loading: false }))
      return { success: false, error: 'No se pudo crear el usuario' }
    }

    // Create usuario record in database
    const { error: insertError } = await supabase
      .from('usuarios')
      .insert({
        auth_user_id: user.id,
        finca_id: fincaId,
        rol: 'dueno', // New users are owners by default (workers are invited)
        nombre,
        email,
      })

    if (insertError) {
      console.error('Error creating usuario:', insertError)
      setState(prev => ({ ...prev, loading: false }))
      return { success: false, error: 'Error al crear el perfil de usuario' }
    }

    setState(prev => ({ ...prev, loading: false }))
    return { success: true }
  }, [])

  // Sign out
  const signOut = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true }))
    await authSignOut()
    setState(prev => ({
      ...prev,
      user: null,
      session: null,
      usuario: null,
      finca: null,
      loading: false,
    }))
  }, [])

  return {
    ...state,
    signInWithEmail,
    signInWithLink,
    signUpWithEmail,
    signOut,
    isOwner: state.usuario?.rol === 'dueno',
  }
}
