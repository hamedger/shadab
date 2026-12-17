/**
 * Buffet meals, prices, grand opening promo, and reservation pricing/cancellation rules.
 *
 * Dependency-free on purpose: identical copies live in
 *   constants/buffetSchedule.ts (web)
 *   server/src/lib/buffetSchedule.ts (Clover payment server — charges reservations)
 * Edit both together.
 */

export const RESTAURANT_TIMEZONE = 'America/Chicago'

export type BuffetMeal = 'breakfast' | 'brunch' | 'lunch' | 'dinner'

export const BUFFET_MEAL_ORDER: BuffetMeal[] = ['breakfast', 'brunch', 'lunch', 'dinner']

export interface BuffetMealConfig {
  label: string
  /** 24h HH:mm, America/Chicago. */
  start: string
  /** 24h HH:mm. An end at or before `start` means the service runs past midnight. */
  end: string
  /** Not served yet: shown as "coming soon" with no hours or price, and not bookable. */
  comingSoon?: boolean
  /** No longer served: hidden everywhere and not bookable. Kept so older reservations still read. */
  discontinued?: boolean
  /** Days it runs (0=Sun … 6=Sat), with a label for them. Every day when unset. */
  days?: { days: number[]; label: string }
  /** Last online seating (24h HH:mm). After it, until close, the buffet is first come, first served. */
  reservationsUntil?: string
  /** Every day — or Mon–Thu only when `weekend` is set. */
  regularPriceCents: number
  grandOpeningPriceCents: number
  /** Fri–Sun prices, when they differ from Mon–Thu. */
  weekend?: { regularPriceCents: number; grandOpeningPriceCents: number }
}

/** Fri, Sat, Sun (0=Sun … 6=Sat) — days a meal with `weekend` prices uses them. */
export const WEEKEND_BUFFET_DAYS = [5, 6, 0]

/** Shown when a booking asks for a meal that isn't offered (lunch). */
export const MEAL_NOT_OFFERED_MESSAGE = "That buffet isn't offered — choose breakfast, brunch or dinner"

/** Breakfast 7 AM–1 PM Mon–Thu; brunch 10 AM–3 PM Fri, Sat & Sun; dinner 6:30 PM–12 AM every day.
 * There is no lunch buffet. Reservations: breakfast until 10 AM and dinner until 9 PM — after that,
 * first come, first served; brunch is bookable until its last seating. */
export const BUFFET_MEALS: Record<BuffetMeal, BuffetMealConfig> = {
  breakfast: {
    label: 'Breakfast',
    start: '07:00',
    end: '13:00',
    days: { days: [1, 2, 3, 4], label: 'Mon – Thu' },
    reservationsUntil: '10:00',
    regularPriceCents: 1399,
    grandOpeningPriceCents: 1399,
  },
  brunch: {
    label: 'Brunch',
    start: '10:00',
    end: '15:00',
    days: { days: [5, 6, 0], label: 'Fri, Sat & Sun' },
    regularPriceCents: 1999,
    grandOpeningPriceCents: 1999,
  },
  lunch: {
    label: 'Lunch',
    start: '14:00',
    end: '17:00',
    discontinued: true,
    regularPriceCents: 2499,
    grandOpeningPriceCents: 1999,
  },
  dinner: {
    label: 'Dinner',
    // Closes at midnight (12 AM).
    start: '18:30',
    end: '00:00',
    reservationsUntil: '21:00',
    regularPriceCents: 2499,
    grandOpeningPriceCents: 1999,
  },
}

/** Not shown to guests or in Admin → Buffet (discontinued meals). */
export function isMealListed(meal: BuffetMeal): boolean {
  return !BUFFET_MEALS[meal].discontinued
}

/** Meals shown on the site, in service order (no discontinued ones). */
export const LISTED_MEALS: BuffetMeal[] = BUFFET_MEAL_ORDER.filter(isMealListed)

/**
 * Whether a meal is switched on in Admin → Buffet (the `mealServing` map on the buffet doc).
 * Coming-soon and discontinued meals are always off; a missing switch means on.
 */
export function isMealSwitchedOn(
  mealServing: Partial<Record<BuffetMeal, boolean>> | null | undefined,
  meal: BuffetMeal,
): boolean {
  const config = BUFFET_MEALS[meal]
  return !config.comingSoon && !config.discontinued && mealServing?.[meal] !== false
}

/** Meals guests can book online (breakfast, brunch and dinner; no lunch buffet). */
export const RESERVABLE_MEALS: BuffetMeal[] = BUFFET_MEAL_ORDER.filter(
  (meal) => !BUFFET_MEALS[meal].comingSoon && !BUFFET_MEALS[meal].discontinued,
)

export function isMealReservable(meal: BuffetMeal): boolean {
  return RESERVABLE_MEALS.includes(meal)
}

/** Grand opening promo week (YYYY-MM-DD, inclusive, America/Chicago). */
export const GRAND_OPENING_START = '2026-10-16'
export const GRAND_OPENING_END = '2026-10-22'
/** Opening day started with dinner. */
export const OPENING_DAY_FIRST_MEAL: BuffetMeal = 'dinner'
/** Breakfast buffet and 24-hour service begin Wednesday, Oct 21 (YYYY-MM-DD, America/Chicago). */
export const BREAKFAST_START_DATE = '2026-10-21'
export const OPEN_24_HOURS_START_DATE = '2026-10-21'
export const BREAKFAST_AND_24_HOURS_START_LABEL = 'Wed, Oct 21'

/** Kids under 4 eat free; kids 4–11 pay half the adult buffet price. */
export const CHILD_FREE_MAX_AGE = 3
export const CHILD_HALF_PRICE_AGES = { min: 4, max: 11 }

/** Online deposit at booking: this share of the buffet price (before tax). The rest — remaining
 * buffet plus all tax — is paid at the restaurant. */
export const RESERVATION_DEPOSIT_PERCENT = 20

export function getReservationDepositCents(subtotalCents: number): number {
  return Math.round((subtotalCents * RESERVATION_DEPOSIT_PERCENT) / 100)
}

/** Free cancellation (full deposit refund) until this many hours before seating. */
export const FREE_CANCELLATION_HOURS = 48
/** Share of the deposit kept when cancelling inside the free-cancellation window (all of it). */
export const LATE_CANCELLATION_FEE_PERCENT = 100

const RESERVATION_SLOT_INTERVAL_MINUTES = 15
/** Last seating is this long before a buffet closes. */
const LAST_SEATING_BEFORE_CLOSE_MINUTES = 30
/** Online bookings must start at least this long after the time of booking (same-day is fine). */
export const RESERVATION_MIN_NOTICE_MINUTES = 120
export const RESERVATION_MIN_NOTICE_LABEL = '2 hours'

/** True when a seating starting at `startsAtMs` is far enough ahead to book online. */
export function hasReservationNotice(startsAtMs: number, nowMs: number = Date.now()): boolean {
  return startsAtMs >= nowMs + RESERVATION_MIN_NOTICE_MINUTES * 60 * 1000
}

export function parseHHmm(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

/** Start/end as minutes after midnight of the service day; `end` may exceed 1440. */
export function getMealWindowMinutes(meal: BuffetMeal): { start: number; end: number } {
  const start = parseHHmm(BUFFET_MEALS[meal].start)
  let end = parseHHmm(BUFFET_MEALS[meal].end)
  if (end <= start) end += 24 * 60
  return { start, end }
}

export function isGrandOpeningWindow(dateString: string): boolean {
  return dateString >= GRAND_OPENING_START && dateString <= GRAND_OPENING_END
}

export function hasGrandOpeningEnded(dateString: string): boolean {
  return dateString > GRAND_OPENING_END
}

/** False before opening day, for meals before the first one on opening day, for breakfast before it starts,
 * coming-soon and discontinued meals, and on days a meal doesn't run (breakfast is Mon–Thu, brunch Fri–Sun). */
export function isMealServedOn(dateString: string, meal: BuffetMeal): boolean {
  if (dateString < GRAND_OPENING_START) return false
  const config = BUFFET_MEALS[meal]
  if (config.comingSoon || config.discontinued) return false
  if (config.days && !config.days.days.includes(getDayOfWeek(dateString))) return false
  if (meal === 'breakfast' && dateString < BREAKFAST_START_DATE) return false
  if (dateString === GRAND_OPENING_START) {
    return BUFFET_MEAL_ORDER.indexOf(meal) >= BUFFET_MEAL_ORDER.indexOf(OPENING_DAY_FIRST_MEAL)
  }
  return true
}

/** Why a meal can't be booked on a date (call only when `isMealServedOn` is false). */
export function getMealNotServedMessage(dateString: string, meal: BuffetMeal): string {
  const config = BUFFET_MEALS[meal]
  if (config.days && !config.days.days.includes(getDayOfWeek(dateString))) {
    return `${config.label} buffet is served ${config.days.label} only — pick another meal or date`
  }
  const first = BUFFET_MEALS[OPENING_DAY_FIRST_MEAL]
  return `${config.label} isn't served that day — opening day starts with ${first.label.toLowerCase()} at ${formatMinutesLabel(parseHHmm(first.start))}`
}

/** 0=Sun … 6=Sat for a YYYY-MM-DD date. */
export function getDayOfWeek(dateString: string): number {
  const [y, m, d] = dateString.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

export function isWeekendBuffetDay(dateString: string): boolean {
  return WEEKEND_BUFFET_DAYS.includes(getDayOfWeek(dateString))
}

function getMealPrices(dateString: string, meal: BuffetMeal) {
  const config = BUFFET_MEALS[meal]
  return config.weekend && isWeekendBuffetDay(dateString) ? config.weekend : config
}

export function getBuffetMealRegularPriceCents(dateString: string, meal: BuffetMeal): number {
  return getMealPrices(dateString, meal).regularPriceCents
}

export function getBuffetMealPriceCents(dateString: string, meal: BuffetMeal): number {
  const prices = getMealPrices(dateString, meal)
  return isGrandOpeningWindow(dateString) ? prices.grandOpeningPriceCents : prices.regularPriceCents
}

export function getChildBuffetPriceCents(adultPriceCents: number): number {
  return Math.round(adultPriceCents / 2)
}

export interface ReservationGuests {
  adults: number
  /** Ages 4–11, half price. */
  children: number
  /** Under 4, free. */
  infants: number
}

export function getReservationPartySize(guests: ReservationGuests): number {
  return guests.adults + guests.children + guests.infants
}

/**
 * Chicago sales tax on prepared food outside the downtown MPEA district (2311 W Devon Ave):
 * 6.25% state + 1.75% Cook County + 1.25% city + 1% RTA + 0.5% Chicago restaurant tax.
 * Keep in sync with TAX_RATE in lib/services/cartService.ts and server/src/lib/cartTotals.ts.
 */
export const RESTAURANT_TAX_RATE = 0.1075

/** Buffet price for the party before tax: adults full price, kids 4–11 half, under 4 free. */
export function getReservationSubtotalCents(
  dateString: string,
  meal: BuffetMeal,
  guests: ReservationGuests,
): number {
  const adultCents = getBuffetMealPriceCents(dateString, meal)
  return adultCents * guests.adults + getChildBuffetPriceCents(adultCents) * guests.children
}

export function getReservationTaxCents(subtotalCents: number): number {
  return Math.round(subtotalCents * RESTAURANT_TAX_RATE)
}

/** Reservations prepay 100% of the buffet for everyone in the party, plus tax. */
export function getReservationTotalCents(
  dateString: string,
  meal: BuffetMeal,
  guests: ReservationGuests,
): number {
  const subtotal = getReservationSubtotalCents(dateString, meal, guests)
  return subtotal + getReservationTaxCents(subtotal)
}

export function formatMinutesLabel(totalMinutes: number): string {
  const minutes = ((totalMinutes % 1440) + 1440) % 1440
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const period = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 || 12
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`
}

/** Parses "6:15 PM" → minutes after midnight (0–1439), or null. */
export function parseSlotLabel(label: string): number | null {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(label.trim())
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour < 1 || hour > 12 || minute > 59) return null
  const isPm = match[3].toUpperCase() === 'PM'
  return (hour % 12) * 60 + minute + (isPm ? 12 * 60 : 0)
}

/** Last bookable seating, minutes after midnight of the service day (may exceed 1440). */
export function getLastReservationMinutes(meal: BuffetMeal): number {
  const { start, end } = getMealWindowMinutes(meal)
  const lastBeforeClose = end - LAST_SEATING_BEFORE_CLOSE_MINUTES
  const until = BUFFET_MEALS[meal].reservationsUntil
  if (!until) return lastBeforeClose
  let cutoff = parseHHmm(until)
  if (cutoff < start) cutoff += 24 * 60
  return Math.min(cutoff, lastBeforeClose)
}

/** "6:30 PM" → "6:30 PM", "10:00 AM" → "10 AM". */
function shortTimeLabel(totalMinutes: number): string {
  return formatMinutesLabel(totalMinutes).replace(':00', '')
}

/**
 * Walk-in window after the last reservation, e.g. "Reservations until 10 AM · 10 AM–1 PM first
 * come, first served". Null when the whole meal is bookable.
 */
export function getWalkInNote(meal: BuffetMeal): string | null {
  const until = BUFFET_MEALS[meal].reservationsUntil
  if (!until) return null
  const { end } = getMealWindowMinutes(meal)
  const from = shortTimeLabel(parseHHmm(until))
  return `Reservations until ${from} · ${from}–${shortTimeLabel(end)} first come, first served`
}

/** Seating times for a meal, 15 minutes apart, up to its reservation cut-off (or 30 minutes before close). */
export function getReservationSlots(meal: BuffetMeal): string[] {
  const { start } = getMealWindowMinutes(meal)
  const last = getLastReservationMinutes(meal)
  const slots: string[] = []
  for (let m = start; m <= last; m += RESERVATION_SLOT_INTERVAL_MINUTES) {
    slots.push(formatMinutesLabel(m))
  }
  return slots
}

/**
 * Minutes after midnight of the reservation date for a slot label. Dinner slots after
 * midnight (e.g. 12:30 AM) belong to the previous evening's service, so they land past 1440.
 */
export function getSlotMinutesFromServiceDay(meal: BuffetMeal, label: string): number | null {
  const minutes = parseSlotLabel(label)
  if (minutes === null) return null
  const { start } = getMealWindowMinutes(meal)
  return minutes < start ? minutes + 24 * 60 : minutes
}

/** Each 90-minute seating block holds at most this many guests (adults, kids and infants). */
export const RESERVATION_BLOCK_CAPACITY = 100
export const RESERVATION_BLOCK_MINUTES = 90
/** Where a meal's blocks are counted from (24h HH:mm); earlier seatings join the first block. */
const RESERVATION_BLOCK_ANCHORS: Partial<Record<BuffetMeal, string>> = { dinner: '19:00' }

/** 0-based 90-minute block a seating falls in — dinner: 7:00–8:15 PM (plus 6:30/6:45) is 0, 8:30–9:45 PM is 1, … */
export function getReservationBlockIndex(meal: BuffetMeal, slotLabel: string): number | null {
  const minutes = getSlotMinutesFromServiceDay(meal, slotLabel)
  if (minutes === null) return null
  const anchor = parseHHmm(RESERVATION_BLOCK_ANCHORS[meal] ?? BUFFET_MEALS[meal].start)
  return Math.max(0, Math.floor((minutes - anchor) / RESERVATION_BLOCK_MINUTES))
}

/** Firestore id of the guest counter for a seating's block: `reservationCapacity/{date}_{meal}_{block}`. */
export function getReservationBlockId(dateString: string, meal: BuffetMeal, slotLabel: string): string | null {
  const block = getReservationBlockIndex(meal, slotLabel)
  return block === null ? null : `${dateString}_${meal}_${block}`
}

/** Seats left in a block, given the guests already booked in it. */
export function getReservationSeatsLeft(bookedGuests: number): number {
  return Math.max(0, RESERVATION_BLOCK_CAPACITY - bookedGuests)
}

/** Message shown when a party doesn't fit in what's left of a block. */
export function getReservationBlockFullMessage(seatsLeft: number): string {
  return seatsLeft > 0
    ? `Only ${seatsLeft} ${seatsLeft === 1 ? 'seat' : 'seats'} left at this time — pick a later seating or call us`
    : 'This seating time is full — pick a later seating or call us'
}

function timeZoneOffsetMs(utcMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(utcMs))
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
  return asUtc - utcMs
}

/** UTC epoch ms for `minutes` after midnight of `dateString` in the restaurant timezone. */
export function restaurantLocalToUtcMs(dateString: string, minutes: number): number {
  const [y, mo, d] = dateString.split('-').map(Number)
  const naive = Date.UTC(y, mo - 1, d, 0, 0) + minutes * 60_000
  let utc = naive - timeZoneOffsetMs(naive, RESTAURANT_TIMEZONE)
  // Second pass settles the offset across DST transitions.
  utc = naive - timeZoneOffsetMs(utc, RESTAURANT_TIMEZONE)
  return utc
}

export function getReservationStartMs(dateString: string, meal: BuffetMeal, slotLabel: string): number | null {
  const minutes = getSlotMinutesFromServiceDay(meal, slotLabel)
  return minutes === null ? null : restaurantLocalToUtcMs(dateString, minutes)
}

export interface CancellationTerms {
  isLateCancellation: boolean
  feeCents: number
  refundCents: number
}

/** Free cancellation 48+ hours before seating; otherwise the deposit is kept. */
export function getCancellationTerms(paidCents: number, startMs: number, nowMs: number = Date.now()): CancellationTerms {
  const isLateCancellation = startMs - nowMs < FREE_CANCELLATION_HOURS * 60 * 60 * 1000
  const feeCents = isLateCancellation ? Math.round((paidCents * LATE_CANCELLATION_FEE_PERCENT) / 100) : 0
  return { isLateCancellation, feeCents, refundCents: paidCents - feeCents }
}

/** Today's date (YYYY-MM-DD) and minutes after midnight in the restaurant timezone. */
export function getRestaurantNow(now: Date = new Date()): { dateString: string; minutes: number; dayOfWeek: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: RESTAURANT_TIMEZONE,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
  }).formatToParts(now)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  const dateString = `${get('year')}-${get('month')}-${get('day')}`
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return {
    dateString,
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
    dayOfWeek: weekdays.indexOf(get('weekday')),
  }
}

export function addDaysToDateString(dateString: string, days: number): string {
  const [y, m, d] = dateString.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d + days))
  return date.toISOString().slice(0, 10)
}
