/**
 * Configurable time windows for action/alert generation
 * These can be overridden per finca in the future
 */

export const ACTION_WINDOWS = {
  // ==========================================
  // Reproduction
  // ==========================================
  
  /** Days after service to expect birth */
  EXPECTED_BIRTH_AFTER_SERVICE_DAYS: 280,
  
  /** Days after birth to expect heat (range) */
  EXPECTED_HEAT_AFTER_BIRTH: {
    min: 45,
    max: 60,
  },
  
  // ==========================================
  // Health - Vaccination reminders (days)
  // ==========================================
  
  VACCINATION_REMINDER_DAYS: {
    'aftosa': 180,           // 6 months
    'brucelosis': 365,       // yearly
    'carbunco': 365,         // yearly
    'rabia': 365,            // yearly
    'leptospirosis': 180,    // 6 months
    'default': 180,          // default 6 months
  } as Record<string, number>,
  
  /** Days after deworming to remind */
  DEWORMING_REMINDER_DAYS: 90,
  
  // ==========================================
  // Alerts
  // ==========================================
  
  /** Days without any activity to flag an animal */
  NO_ACTIVITY_WARNING_DAYS: 90,
  
  /** Buckets for upcoming birth warnings (days) */
  UPCOMING_BIRTH_WARNING_DAYS: [7, 15, 30],
  
  /** Days before vaccine expiration to warn */
  VACCINE_EXPIRATION_WARNING_DAYS: 30,
  
  // ==========================================
  // Production
  // ==========================================
  
  /** Days between weight checks for fattening cattle */
  WEIGHT_CHECK_INTERVAL_DAYS: 30,
  
} as const

/**
 * Get vaccination reminder days for a specific vaccine
 */
export function getVaccinationReminderDays(vaccineName: string): number {
  const normalized = vaccineName.toLowerCase().trim()
  
  for (const [key, days] of Object.entries(ACTION_WINDOWS.VACCINATION_REMINDER_DAYS)) {
    if (normalized.includes(key)) {
      return days
    }
  }
  
  return ACTION_WINDOWS.VACCINATION_REMINDER_DAYS.default
}

/**
 * Priority based on days until action is due
 */
export function getPriorityFromDays(daysUntil: number): 'alta' | 'media' | 'baja' {
  if (daysUntil <= 7) return 'alta'
  if (daysUntil <= 15) return 'media'
  return 'baja'
}
