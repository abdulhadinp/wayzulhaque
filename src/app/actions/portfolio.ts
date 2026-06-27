'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function getPortfolioContent() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('portfolio_content')
    .select('section, content')

  if (error) {
    return {}
  }

  // Convert array to object for easy access
  const content: Record<string, string> = {}
  data?.forEach((item) => {
    content[item.section] = item.content
  })

  return content
}

export async function updatePortfolioSection(section: string, content: string) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('portfolio_content')
    .upsert(
      { section, content },
      { onConflict: 'section' }
    )

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/')
  revalidatePath('/cms/portfolio')
  return { success: true }
}
