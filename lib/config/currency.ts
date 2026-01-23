/**
 * Global currency configuration
 * Default: CRC (Costa Rican Colones)
 * Future: USD support
 */

export type Moneda = 'CRC' | 'USD'

export const MONEDA_DEFAULT: Moneda = 'CRC'

export const MONEDA_CONFIG: Record<Moneda, {
  codigo: string
  simbolo: string
  nombre: string
  decimales: number
}> = {
  CRC: {
    codigo: 'CRC',
    simbolo: '₡',
    nombre: 'Colones',
    decimales: 0, // Colones typically don't use decimals
  },
  USD: {
    codigo: 'USD',
    simbolo: '$',
    nombre: 'Dólares',
    decimales: 2,
  },
}

/**
 * Format a number as currency
 */
export function formatCurrency(amount: number, moneda: Moneda = MONEDA_DEFAULT): string {
  const config = MONEDA_CONFIG[moneda]
  
  const formatted = new Intl.NumberFormat('es-CR', {
    minimumFractionDigits: config.decimales,
    maximumFractionDigits: config.decimales,
  }).format(amount)
  
  return `${config.simbolo} ${formatted}`
}

/**
 * Get currency symbol
 */
export function getCurrencySymbol(moneda: Moneda = MONEDA_DEFAULT): string {
  return MONEDA_CONFIG[moneda].simbolo
}
