import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/db'

// POST - Upload image for photo album. V2: any signed-in staff member can post (Figma: Photos 70:942).
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth()
    // Try to use admin client (bypasses RLS), fallback to regular client
    let supabase
    try {
      supabase = createAdminClient()
    } catch {
      // Fallback to regular client if service key not available
      supabase = createServerClient()
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    // Optional album name (V2 photo albums). Stored in the existing title column.
    const albumField = formData.get('album')
    const album = typeof albumField === 'string' ? albumField.trim().slice(0, 80) || null : null

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'File must be an image' },
        { status: 400 }
      )
    }

    // Validate file size (max 10MB for photos)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File size must be less than 10MB' },
        { status: 400 }
      )
    }

    // Generate unique filename
    const timestamp = Date.now()
    const randomString = Math.random().toString(36).substring(2, 15)
    // Anyone can upload now, so don't trust the filename for the extension
    const fileExt = (file.type.split('/')[1] ?? 'jpg').replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'jpg'
    const fileName = `photos/${timestamp}-${randomString}.${fileExt}`

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('photo-albums')
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert: false,
      })

    if (uploadError) {
      console.error('Error uploading file:', uploadError)
      return NextResponse.json(
        { error: 'Failed to upload image' },
        { status: 500 }
      )
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('photo-albums')
      .getPublicUrl(fileName)

    // Save metadata to database
    const { data: photoData, error: dbError } = await supabase
      .from('photo_albums')
      .insert({
        imageUrl: urlData.publicUrl,
        imagePath: fileName,
        title: album,
        description: null,
        weekendDate: null,
        uploadedBy: user.id,
      })
      .select()
      .single()

    if (dbError) {
      console.error('Error saving photo metadata:', dbError)
      // Try to delete the uploaded file if database insert fails
      await supabase.storage
        .from('photo-albums')
        .remove([fileName])
      
      return NextResponse.json(
        { error: 'Failed to save photo metadata' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      id: photoData.id,
      url: urlData.publicUrl,
      path: fileName,
    })
  } catch (error) {
    console.error('Error in POST /api/photo-album/upload:', error)
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }
}
