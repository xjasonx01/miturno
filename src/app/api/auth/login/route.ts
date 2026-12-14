import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { setSessionCookie, verifyPassword } from '@/lib/auth'
import { ensureSeed } from '@/lib/ensure-seed'

export const dynamic = 'force-dynamic'

function publicDbError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e)
  return msg
    .replace(/postgres(?:ql)?:\/\/\S+/gi, '[db]')
    .replace(/file:\S+/gi, '[db]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 280)
}

export async function POST(req: NextRequest) {
  try {
    await ensureSeed()
    const { email, password } = await req.json()
    if (!email || !password) {
      return NextResponse.json({ error: 'missing_fields' }, { status: 400 })
    }
    const admin = await db.adminUser.findUnique({
      where: { email: String(email).trim().toLowerCase() },
    })
    if (!admin || !verifyPassword(String(password), admin.passwordHash)) {
      return NextResponse.json({ error: 'invalid_credentials' }, { status: 401 })
    }
    await setSessionCookie(admin.email)
    return NextResponse.json({ ok: true, email: admin.email })
  } catch (e) {
    console.error('login', e)
    return NextResponse.json({ error: 'server_error', detail: publicDbError(e) }, { status: 503 })
  }
}
