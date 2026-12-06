import 'server-only'
import { google } from 'googleapis'
import { getGoogleAuth, withTimeout } from './auth'
import type { BookingWithCustomer } from '@/lib/types'
import { SOURCE_LABEL } from '@/lib/types'
import { toLocalDateStr, toLocalTimeStr } from '@/lib/time'

export const SHEET_HEADERS = [
  'Booking Code',
  'Created At',
  'Source',
  'Customer Name',
  'Phone',
  'Services',
  'Duration',
  'Total Price',
  'Date',
  'Time',
  'Payment Status',
  'Booking Status',
] as const

const TZ = 'Asia/Bangkok'

function sheetId(): string {
  const id = process.env.GOOGLE_SHEET_ID
  if (!id) throw new Error('GOOGLE_SHEET_ID is not set')
  return id
}

function tab(): string {
  return process.env.GOOGLE_SHEET_TAB || 'Bookings'
}

function toRow(b: BookingWithCustomer): (string | number)[] {
  const created = new Date(b.created_at)
  const start = new Date(b.start_time)
  const end = new Date(b.end_time)
  return [
    b.booking_code,
    `${toLocalDateStr(created, TZ)} ${toLocalTimeStr(created, TZ)}`,
    SOURCE_LABEL[b.source_channel],
    b.customer.name,
    `'${b.customer.phone}`, // keep leading zero
    b.services_json.map((s) => s.name_th).join(', '),
    b.total_duration_mins,
    Number(b.total_price_thb),
    toLocalDateStr(start, TZ),
    `${toLocalTimeStr(start, TZ)}-${toLocalTimeStr(end, TZ)}`,
    b.payment_status,
    b.booking_status,
  ]
}

/** Ensures the header row exists (cheap check of A1). */
async function ensureHeader() {
  const sheets = google.sheets({ version: 'v4', auth: getGoogleAuth() })
  const res = await withTimeout(
    sheets.spreadsheets.values.get({ spreadsheetId: sheetId(), range: `${tab()}!A1:L1` }),
    10000,
    'Sheets header read',
  )
  if (!res.data.values?.[0]?.[0]) {
    await withTimeout(
      sheets.spreadsheets.values.update({
        spreadsheetId: sheetId(),
        range: `${tab()}!A1:L1`,
        valueInputOption: 'RAW',
        requestBody: { values: [[...SHEET_HEADERS]] },
      }),
      10000,
      'Sheets header write',
    )
  }
}

/** Append a new booking row. Returns the 1-based sheet row index. */
export async function appendBookingRow(b: BookingWithCustomer): Promise<number> {
  await ensureHeader()
  const sheets = google.sheets({ version: 'v4', auth: getGoogleAuth() })
  const res = await withTimeout(
    sheets.spreadsheets.values.append({
      spreadsheetId: sheetId(),
      range: `${tab()}!A:L`,
      valueInputOption: 'USER_ENTERED',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: [toRow(b)] },
    }),
    10000,
    'Sheets append',
  )
  const updatedRange = res.data.updates?.updatedRange ?? '' // e.g. "Bookings!A12:L12"
  const match = updatedRange.match(/![A-Z]+(\d+)/)
  if (!match) throw new Error(`Cannot parse appended row index from "${updatedRange}"`)
  return Number(match[1])
}

/** Overwrite an existing row (status/payment updates). */
export async function updateBookingRow(b: BookingWithCustomer, rowIndex: number): Promise<void> {
  const sheets = google.sheets({ version: 'v4', auth: getGoogleAuth() })
  // Safety: verify the row still belongs to this booking before overwriting.
  const check = await withTimeout(
    sheets.spreadsheets.values.get({ spreadsheetId: sheetId(), range: `${tab()}!A${rowIndex}` }),
    10000,
    'Sheets verify',
  )
  if (check.data.values?.[0]?.[0] !== b.booking_code) {
    throw new Error(`ROW_MISMATCH: row ${rowIndex} does not contain ${b.booking_code}`)
  }
  await withTimeout(
    sheets.spreadsheets.values.update({
      spreadsheetId: sheetId(),
      range: `${tab()}!A${rowIndex}:L${rowIndex}`,
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: [toRow(b)] },
    }),
    10000,
    'Sheets update',
  )
}

/** Find the row index of a booking code (used when stored row index is stale). */
export async function findBookingRow(bookingCode: string): Promise<number | null> {
  const sheets = google.sheets({ version: 'v4', auth: getGoogleAuth() })
  const res = await withTimeout(
    sheets.spreadsheets.values.get({ spreadsheetId: sheetId(), range: `${tab()}!A:A` }),
    10000,
    'Sheets search',
  )
  const idx = (res.data.values ?? []).findIndex((r) => r[0] === bookingCode)
  return idx >= 0 ? idx + 1 : null
}
