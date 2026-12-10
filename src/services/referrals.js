import { postJson } from './api'

const PENDING_KEY = 'unihelp_pending_partner_referral_v1'
const VISITOR_KEY = 'unihelp_partner_visitor_v1'
const CLICK_KEY = 'unihelp_partner_clicks_v1'
const TTL = 30 * 24 * 60 * 60 * 1000

const validCode = (value) => /^[A-Za-z0-9_-]{4,32}$/.test(String(value || ''))

const getVisitorId = () => {
  let value = localStorage.getItem(VISITOR_KEY)
  if (!value) {
    value = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
    localStorage.setItem(VISITOR_KEY, value)
  }
  return value
}

export const getPendingReferral = () => {
  try {
    const pending = JSON.parse(localStorage.getItem(PENDING_KEY) || 'null')
    if (!validCode(pending?.code) || Date.now() - Number(pending.capturedAt) > TTL) {
      localStorage.removeItem(PENDING_KEY)
      return null
    }
    return pending.code.toUpperCase()
  } catch {
    return null
  }
}

export async function captureWebReferral(search = window.location.search) {
  const code = new URLSearchParams(search).get('ref')?.trim().toUpperCase()
  if (!validCode(code)) return getPendingReferral()

  localStorage.setItem(PENDING_KEY, JSON.stringify({ code, capturedAt: Date.now() }))
  try {
    const clicked = JSON.parse(sessionStorage.getItem(CLICK_KEY) || '{}')
    if (clicked[code]) return code
    await postJson('/api/partners/referrals/click', { referralCode: code, visitorId: getVisitorId(), source: 'web' })
    sessionStorage.setItem(CLICK_KEY, JSON.stringify({ ...clicked, [code]: true }))
  } catch (error) {
    console.warn('[Referral] Could not record website referral click:', error?.message || error)
  }
  return code
}

export const clearPendingReferral = () => localStorage.removeItem(PENDING_KEY)
