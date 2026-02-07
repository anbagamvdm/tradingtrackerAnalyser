import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Tax from '@/models/Tax';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await dbConnect();
    const body = await request.json();

    const updatedTax = await Tax.findByIdAndUpdate(id, body, {
      new: true,
      runValidators: true,
    });

    if (!updatedTax) {
      return NextResponse.json({ success: false, error: 'Tax entry not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updatedTax });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await dbConnect();
    
    const deletedTax = await Tax.findByIdAndDelete(id);

    if (!deletedTax) {
      return NextResponse.json({ success: false, error: 'Tax entry not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: {} });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
