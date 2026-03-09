
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const productsArray = await request.json();

    
    const result = await prisma.product.createMany({
      data: productsArray.map((p: any) => ({
        name: p.name,
        location: p.location || 'Galpão',
        belongsTo: p.belongsTo || 'Matriz',
        sn: p.sn ? String(p.sn) : null,
        quantity: Number(p.quantity) || 0,
        isBatch: p.isBatch || false,
      })),
    });

    return NextResponse.json({ message: `${result.count} produtos importados!` });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Erro ao processar planilha' }, { status: 500 });
  }
}