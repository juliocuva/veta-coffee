import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import CatalogClient from './CatalogClient'

export const revalidate = 60 // Revalidate every 60 seconds (ISR)

export async function generateMetadata({ params }) {
  const { slug } = await params
  const supabase = await createClient()
  const { data: roaster } = await supabase
    .from('roasters')
    .select('name, description')
    .eq('slug', slug)
    .single()

  if (!roaster) return { title: 'No encontrado' }

  return {
    title: `${roaster.name} · Pedido directo`,
    description: roaster.description || `Café de especialidad de ${roaster.name}`,
  }
}

export default async function SlugPage({ params }) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: roaster } = await supabase
    .from('roasters')
    .select('*')
    .eq('slug', slug)
    .single()

  const { data: settings } = await supabase
    .from('roaster_settings')
    .select('*')
    .eq('roaster_id', roaster.id)
    .single()

  return <CatalogClient roaster={roaster} settings={settings || {}} />
}
