import { getJson, postJson, putJson } from './api'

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
  return getPendingReferralDetails()?.code || null
}

export const getPendingReferralDetails = () => {
  try {
    const pending = JSON.parse(localStorage.getItem(PENDING_KEY) || 'null')
    if (!validCode(pending?.code) || Date.now() - Number(pending.capturedAt) > TTL) {
      localStorage.removeItem(PENDING_KEY)
      return null
    }
    return { ...pending, code: pending.code.toUpperCase() }
  } catch {
    return null
  }
}

export const savePendingReferral = (code, visitorId = '') => {
  const normalized = String(code || '').trim().toUpperCase()
  if (!validCode(normalized)) return false
  localStorage.setItem(PENDING_KEY, JSON.stringify({ code: normalized, visitorId: visitorId || undefined, capturedAt: Date.now() }))
  return true
}

export async function resolveReferralCode(code) {
  const normalized = String(code || '').trim().toUpperCase()
  if (!validCode(normalized)) return null
  try {
    return await getJson(`/api/partners/referrals/resolve?code=${encodeURIComponent(normalized)}`)
  } catch {
    return null
  }
}

export async function captureWebReferral(search = window.location.search) {
  const code = new URLSearchParams(search).get('ref')?.trim().toUpperCase()
  if (!validCode(code)) return getPendingReferral()

  savePendingReferral(code)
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

export async function attributePendingWebReferral(user, profile = {}) {
  const referralCode = getPendingReferral()
  if (!referralCode || !user) return null
  try {
    await putJson('/api/users', {
      display_name: profile.displayName || user.displayName || '',
      username: profile.username || user.displayName || user.email || '',
      email: profile.email || user.email || '',
    })
    const result = await postJson('/api/partners/referrals/attribute', { referralCode })
    if (result?.success) clearPendingReferral()
    return result
  } catch (error) {
    if (error?.responseData?.code === 'REFERRAL_NOT_NEW_USER') clearPendingReferral()
    throw error
  }
}
