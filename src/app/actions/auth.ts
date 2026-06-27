'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

export async function signUp(formData: FormData) {
  const supabase = await createClient()

  const fullName = formData.get('fullName') as string
  const email = formData.get('email') as string
  const phone = formData.get('phone') as string
  const password = formData.get('password') as string

  if (!fullName || !email || !password) {
    return { error: 'Please fill in all required fields.' }
  }

  if (password.length < 6) {
    return { error: 'Password must be at least 6 characters.' }
  }

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        phone: phone || '',
        role: 'student',
      },
    },
  })

  if (error) {
    if (error.message.includes('already registered')) {
      return { error: 'This email is already registered. Please log in.' }
    }
    return { error: error.message }
  }

  return { success: 'Account created! Please wait for teacher approval before logging in.' }
}

export async function signIn(formData: FormData) {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string

  if (!email || !password) {
    return { error: 'Please enter your email and password.' }
  }

  const { data: authData, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return { error: 'Invalid email or password.' }
  }

  // Check user profile status
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, status')
    .eq('id', authData.user.id)
    .single()

  if (!profile) {
    await supabase.auth.signOut()
    return { error: 'Profile not found. Please contact the teacher.' }
  }

  if (profile.role === 'student' && profile.status === 'pending') {
    await supabase.auth.signOut()
    return { error: 'Your account is pending approval. Please wait for the teacher to approve your request.' }
  }

  if (profile.role === 'student' && profile.status === 'blocked') {
    await supabase.auth.signOut()
    return { error: 'Your account has been blocked. Please contact the teacher.' }
  }

  if (profile.role === 'teacher') {
    redirect('/cms')
  }

  redirect('/dashboard')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/')
}
