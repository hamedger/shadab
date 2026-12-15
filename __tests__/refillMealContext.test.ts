import { getRefillMealContext } from '../lib/admin/refillAnalytics'

describe('getRefillMealContext', () => {
  // 11 AM falls inside both the breakfast (Mon–Thu) and brunch (Fri–Sun) hours.
  it('picks breakfast on weekdays and brunch Fri–Sun', () => {
    expect(getRefillMealContext(new Date('2026-12-16T11:00:00-06:00')).meal).toBe('breakfast')
    expect(getRefillMealContext(new Date('2026-12-18T11:00:00-06:00')).meal).toBe('brunch')
    expect(getRefillMealContext(new Date('2026-12-18T16:00:00-06:00')).meal).toBeNull()
    expect(getRefillMealContext(new Date('2026-12-18T20:00:00-06:00')).meal).toBe('dinner')
  })
})
