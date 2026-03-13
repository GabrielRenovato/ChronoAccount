import { defineEventHandler, getRouterParam, getHeader, createError } from 'h3';
import { prisma } from '../../../../lib/prisma';
import jwt from 'jsonwebtoken';

const SECRET = process.env['JWT_SECRET'] || 'chave-secreta-padrao-dev';

export default defineEventHandler(async (event) => {
    const authHeader = getHeader(event, 'Authorization');
    if (!authHeader) throw createError({ statusCode: 401, message: 'Token não fornecido' });

    let userId: string;
    try {
        const token = authHeader.replace('Bearer ', '');
        const decoded: any = jwt.verify(token, SECRET);
        userId = decoded.userId;
    } catch (e) {
        throw createError({ statusCode: 401, message: 'Token inválido' });
    }

    const id = getRouterParam(event, 'id');
    if (!id) throw createError({ statusCode: 400, message: 'ID obrigatório' });

    const transaction = await prisma.transaction.findUnique({
        where: { id },
        include: { children: true }
    });

    if (!transaction) {
        throw createError({ statusCode: 404, message: 'Transação não encontrada' });
    }

    if (transaction.userId !== userId) {
        throw createError({ statusCode: 403, message: 'Acesso negado' });
    }

    try {
        if (transaction.children && transaction.children.length > 0) {
            await prisma.$transaction([
                prisma.transaction.deleteMany({
                    where: { parentId: id }
                }),
                prisma.transaction.delete({
                    where: { id }
                })
            ]);

            return {
                success: true,
                message: `Transação parcelada e suas ${transaction.children.length} parcelas removidas.`
            };
        }

        await prisma.transaction.delete({
            where: { id }
        });

        return { success: true, message: 'Transação removida.' };

    } catch (error) {
        console.error('Erro ao deletar:', error);
        throw createError({ statusCode: 500, message: 'Erro ao remover registro' });
    }
});
