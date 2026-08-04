'use server'

import { createClient } from '@/lib/supabase/server'

export async function createOrderAction(orderData) {
  const supabase = await createClient()

  // 1. Insertar el pedido principal
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert([
      {
        roaster_id: orderData.roaster_id,
        customer_phone: orderData.customer_phone,
        customer_name: orderData.customer_name,
        total_amount: orderData.total_amount,
        status: 'PENDING'
      }
    ])
    .select()
    .single()

  if (orderError) {
    console.error('Error al insertar el pedido:', orderError)
    return { success: false, error: orderError.message }
  }

  // 2. Verificar el programa de fidelización del tostador
  const { data: settings, error: settingsError } = await supabase
    .from('roaster_settings')
    .select('loyalty_program_enabled, loyalty_orders_required, loyalty_reward_name')
    .eq('roaster_id', orderData.roaster_id)
    .single()

  // Si no hay configuración o está desactivado, terminamos aquí con éxito
  if (settingsError || !settings?.loyalty_program_enabled) {
    return { success: true, data: order }
  }

  // 3. Contar compras en fechas distintas
  // Supabase/PostgREST no tiene un count(distinct) directo por fecha, 
  // así que obtenemos los pedidos y hacemos el filtro en JS,
  // O podemos llamar a una RPC (Función de PostgreSQL). 
  // Para mantenerlo simple y sin requerir funciones complejas en DB:
  const { data: pastOrders, error: countError } = await supabase
    .from('orders')
    .select('created_at')
    .eq('roaster_id', orderData.roaster_id)
    .eq('customer_phone', orderData.customer_phone)

  if (!countError && pastOrders) {
    // Agrupar por fecha local (YYYY-MM-DD)
    const uniqueDates = new Set(
      pastOrders.map(o => new Date(o.created_at).toISOString().split('T')[0])
    )

    const visitCount = uniqueDates.size
    const required = settings.loyalty_orders_required || 10

    // 4. Si la visita actual hace que el número sea múltiplo del requerido
    // (Ej. 5, 10, 15... asumiendo que hoy es la visita que completa el ciclo)
    if (visitCount > 0 && visitCount % required === 0) {
      // Registrar la recompensa
      const { error: rewardError } = await supabase
        .from('loyalty_rewards')
        .insert([
          {
            roaster_id: orderData.roaster_id,
            customer_phone: orderData.customer_phone,
            reward_type: settings.loyalty_reward_name
          }
        ])

      if (rewardError) {
        console.error('Error al generar la recompensa:', rewardError)
      } else {
        console.log(`Recompensa generada para el cliente ${orderData.customer_phone} del tostador ${orderData.roaster_id}`)
      }
    }
  }

  return { success: true, data: order }
}
