// src/app/api/products/[id]/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    // No Next.js 15/16, o params deve ser aguardado se for assíncrono
    const { id } = await params; 
    const productId = Number(id);

    await prisma.product.delete({
      where: { id: productId },
    });

    return NextResponse.json({ message: 'Deletado' });
  } catch (error) {
    console.error("Erro ao deletar:", error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}

// Aproveite e deixe o PUT pronto também para os botões de + e -
export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const updated = await prisma.product.update({
      where: { id: Number(id) },
      data: body,
    });

    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao atualizar' }, { status: 500 });
  }
}