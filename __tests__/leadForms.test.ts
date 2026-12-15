jest.mock('../lib/firebase', () => ({
  isFirebaseConfigured: false,
  db: {},
}))

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  addDoc: jest.fn(),
  serverTimestamp: jest.fn(),
}))

import { validateReservation } from '../lib/services/reservationService'
import { validateCatering } from '../lib/services/cateringService'

describe('reservationService validation', () => {
  // Pin "now" before opening day so the Oct 16–22 grand opening fixtures stay valid.
  beforeAll(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-10-05T17:00:00Z'))
  })
  afterAll(() => {
    jest.useRealTimers()
  })

  const validInput = {
    userId: 'guest',
    name: 'Jane Doe',
    email: 'jane@example.com',
    phone: '8777423222',
    meal: 'dinner' as const,
    adults: 2,
    children: 1,
    infants: 0,
    date: '2026-10-16',
    time: '7:00 PM',
  }

  it('accepts valid reservation input', () => {
    const result = validateReservation(validInput)
    expect(result.errors).toHaveLength(0)
    expect(result.valid).toBe(true)
  })

  it('does not require an email (confirmation is texted)', () => {
    expect(validateReservation({ ...validInput, email: '' }).valid).toBe(true)
    expect(validateReservation({ ...validInput, email: undefined }).valid).toBe(true)
  })

  it('rejects an invalid email when one is given', () => {
    const result = validateReservation({ ...validInput, email: 'not-an-email' })
    expect(result.valid).toBe(false)
    expect(result.errors[0]).toMatch(/email/i)
  })

  it('requires a cell phone', () => {
    const result = validateReservation({ ...validInput, phone: '' })
    expect(result.valid).toBe(false)
    expect(result.errors[0]).toMatch(/cell phone/i)
  })

  it('requires a meal', () => {
    const result = validateReservation({ ...validInput, meal: '' })
    expect(result.valid).toBe(false)
    expect(result.errors[0]).toMatch(/dinner/i)
  })

  it('requires at least one adult', () => {
    const result = validateReservation({ ...validInput, adults: 0 })
    expect(result.valid).toBe(false)
    expect(result.errors[0]).toMatch(/adult/i)
  })

  it('rejects a seating time outside the selected meal', () => {
    const result = validateReservation({ ...validInput, meal: 'breakfast', time: '7:00 PM' })
    expect(result.valid).toBe(false)
  })

  it('accepts the last dinner seating (9 PM) and Sundays; later is walk-in only', () => {
    expect(validateReservation({ ...validInput, date: '2026-10-18', time: '9:00 PM' }).valid).toBe(true)
    expect(validateReservation({ ...validInput, date: '2026-10-18', time: '9:15 PM' }).valid).toBe(false)
    expect(validateReservation({ ...validInput, date: '2026-10-18', time: '12:30 AM' }).valid).toBe(false)
  })

  it('takes brunch reservations on Fri, Sat & Sun only, and breakfast Mon–Thu only', () => {
    // 2026-10-23 is a Friday, 2026-10-21 a Wednesday.
    expect(validateReservation({ ...validInput, date: '2026-10-23', meal: 'brunch', time: '10:00 AM' }).valid).toBe(true)
    expect(validateReservation({ ...validInput, date: '2026-10-23', meal: 'brunch', time: '2:30 PM' }).valid).toBe(true)
    expect(validateReservation({ ...validInput, date: '2026-10-23', meal: 'brunch', time: '2:45 PM' }).valid).toBe(false)
    const weekday = validateReservation({ ...validInput, date: '2026-10-21', meal: 'brunch', time: '11:00 AM' })
    expect(weekday.valid).toBe(false)
    expect(weekday.errors[0]).toMatch(/Fri, Sat & Sun only/)
    expect(validateReservation({ ...validInput, date: '2026-10-21', meal: 'breakfast', time: '8:00 AM' }).valid).toBe(true)
    const friday = validateReservation({ ...validInput, date: '2026-10-23', meal: 'breakfast', time: '8:00 AM' })
    expect(friday.valid).toBe(false)
    expect(friday.errors[0]).toMatch(/Mon – Thu only/)
  })

  it('requires 2 hours notice for same-day seatings', () => {
    // 2026-10-19 5:30 PM Chicago (CDT = UTC-5)
    jest.setSystemTime(new Date('2026-10-19T22:30:00Z'))
    const sameDay = { ...validInput, date: '2026-10-19', meal: 'dinner' as const }
    const tooSoon = validateReservation({ ...sameDay, time: '7:15 PM' })
    expect(tooSoon.valid).toBe(false)
    expect(tooSoon.errors[0]).toMatch(/2 hours' notice/)
    expect(validateReservation({ ...sameDay, time: '7:30 PM' }).valid).toBe(true)
    jest.setSystemTime(new Date('2026-10-05T17:00:00Z'))
  })

  it('does not take lunch reservations', () => {
    const result = validateReservation({ ...validInput, date: '2026-10-18', meal: 'lunch', time: '2:00 PM' })
    expect(result.valid).toBe(false)
    expect(result.errors[0]).toMatch(/isn't offered/)
  })

  it('rejects dates before opening day', () => {
    const result = validateReservation({ ...validInput, date: '2026-10-10' })
    expect(result.valid).toBe(false)
    expect(result.errors[0]).toMatch(/open 2026-10-16/)
  })
})

describe('cateringService validation', () => {
  const validInput = {
    name: 'John Smith',
    email: 'john@example.com',
    phone: '2485559876',
    eventDate: '2099-07-20',
    headcount: 50,
  }

  it('accepts valid catering input', () => {
    const result = validateCatering(validInput)
    expect(result.valid).toBe(true)
  })

  it('rejects headcount under 10', () => {
    const result = validateCatering({ ...validInput, headcount: 5 })
    expect(result.valid).toBe(false)
    expect(result.errors[0]).toMatch(/10 guests/i)
  })
})
