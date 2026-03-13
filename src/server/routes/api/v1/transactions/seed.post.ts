import { defineEventHandler, readBody } from 'h3';
import { prisma } from '../../../../lib/prisma';

export default defineEventHandler(async (event) => {
    const body = await readBody(event);




    const tx = await prisma.transaction.create({
        data: {
            description: body.description,
            amount: Number(body.amount),
            type: body.type,
            category: body.category,
            date: new Date(body.date),
            userId: body.userId,
            status: body.status || 'Pago'
        }
    });

    return { success: true, tx };
});
