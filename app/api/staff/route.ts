import { NextRequest, NextResponse } from 'next/server'
import { isVenue } from '@/lib/v2/cash-up'
import { requireAuth, requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import {
  allowedCreateRoles,
  canViewTargetStaffCode,
  MASKED_STAFF_CODE,
} from '@/lib/staff-permissions'
import type { User, UserRole } from '@/types/database'

// GET all staff members
export async function GET(request: NextRequest) {
  try {
    // Allow both managers and admins to fetch staff
    const user = await requireAuth()
    const supabase = createServerClient()

    // Check if user is manager or admin
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!userData || !['manager', 'admin'].includes(userData.role)) {
      return NextResponse.json(
        { error: 'Unauthorized - Manager or Admin access required' },
        { status: 403 }
      )
    }

    const viewerRole = userData.role as UserRole
    
    const { searchParams } = new URL(request.url)
    const active = searchParams.get('active')
    const role = searchParams.get('role')
    const site = searchParams.get('site')
    const search = searchParams.get('search')

    let query = supabase
      .from('users')
      .select('*')
      .order('createdAt', { ascending: false })

    if (active !== null && active !== '') {
      query = query.eq('active', active === 'true')
    }

    if (role) {
      query = query.eq('role', role)
    }

    if (site) {
      query = query.eq('site', site)
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,staffCode.ilike.%${search}%`)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching staff:', error)
      return NextResponse.json(
        { error: 'Failed to fetch staff' },
        { status: 500 }
      )
    }

    const rows = (data || []) as User[]
    const sanitized = rows.map((row) => {
      if (!canViewTargetStaffCode(viewerRole, row.role)) {
        return { ...row, staffCode: MASKED_STAFF_CODE }
      }
      return row
    })

    return NextResponse.json({
      staff: sanitized,
      viewerRole,
      allowedCreateRoles: allowedCreateRoles(viewerRole),
    })
  } catch (error) {
    console.error('Error in GET /api/staff:', error)
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }
}

// POST - Create new staff member
export async function POST(request: NextRequest) {
  try {
    const currentUser = await requireManager()
    const supabase = createServerClient()

    const body = await request.json()
    const { name, staffCode, role, site, isMaintenance, cashUpVenues } = body

    if (!name || !staffCode || !role) {
      return NextResponse.json(
        { error: 'Name, staff code, and role are required' },
        { status: 400 }
      )
    }

    // Validate staff code format (4 digits)
    if (!/^\d{4}$/.test(staffCode)) {
      return NextResponse.json(
        { error: 'Staff code must be 4 digits' },
        { status: 400 }
      )
    }

    // Validate role
    if (!['staff', 'manager', 'admin', 'maintenance'].includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role' },
        { status: 400 }
      )
    }

    const permitted = allowedCreateRoles(currentUser.role)
    if (!permitted.includes(role as UserRole)) {
      return NextResponse.json(
        {
          error:
            currentUser.role === 'manager'
              ? 'Managers can only create staff or maintenance accounts'
              : 'You cannot create accounts with this role',
        },
        { status: 403 }
      )
    }

    // Maintenance accounts roam between venues — fixed site label instead of a specific venue
    const resolvedSite = role === 'maintenance' ? 'Maintenance' : site || null

    const { data, error } = await supabase
      .from('users')
      .insert({
        name,
        staffCode,
        role,
        site: resolvedSite,
        active: true,
        ...(typeof isMaintenance === 'boolean' && { isMaintenance }),
        // Venues they can cash up at (scripts/83); only sent when some are ticked
        ...(Array.isArray(cashUpVenues) &&
          cashUpVenues.length > 0 &&
          role !== 'manager' &&
          role !== 'admin' && { cashUpVenues: Array.from(new Set(cashUpVenues.filter(isVenue))) }),
      })
      .select()
      .single()

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { error: 'Staff code already exists' },
          { status: 409 }
        )
      }
      console.error('Error creating staff:', error)
      return NextResponse.json(
        { error: 'Failed to create staff member' },
        { status: 500 }
      )
    }

    return NextResponse.json(data as User, { status: 201 })
  } catch (error) {
    console.error('Error in POST /api/staff:', error)
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }
}
