import { defineEventHandler, getQuery, getHeader, createError } from 'h3';
import { prisma } from '../../../../lib/prisma';
import jwt from 'jsonwebtoken';

const SECRET = process.env['JWT_SECRET'] || 'chave-secreta-padrao-dev';

export default defineEventHandler(async (event) => {

    const authHeader = getHeader(event, 'Authorization');
    if (!authHeader) {
        throw createError({ statusCode: 401, statusMessage: 'Token não fornecido' });
    }

    const token = authHeader.replace('Bearer ', '');

    try {

        const decoded: any = jwt.verify(token, SECRET);
        const userId = decoded.userId;


        const query = getQuery(event);
        const start = query['start'] ? new Date(String(query['start'])) : undefined;
        const end = query['end'] ? new Date(String(query['end'])) : undefined;
        const status = query['status'] ? String(query['status']) : undefined;
        const search = query['search'] ? String(query['search']).toLowerCase() : undefined;


        const dateFilter = (start && end) ? {
            date: {
                gte: start,
                lte: end
            }
        } : {};

        const statusFilter = (status && status !== 'all') ? {
            status: status
        } : {};


        const allTransactions = await prisma.transaction.findMany({
            where: {
                userId: userId,
                ...dateFilter,
                ...statusFilter
            },
            orderBy: { date: 'desc' },
            include: {
                children: {
                    orderBy: { installmentNumber: 'asc' }
                }
            }
        });


        let filteredTransactions = allTransactions.filter(tx => {
            return !tx.children || tx.children.length === 0;
        });


        if (search) {
            filteredTransactions = filteredTransactions.filter(tx =>
                tx.description.toLowerCase().includes(search) ||
                tx.category.toLowerCase().includes(search)
            );
        }


        const income = filteredTransactions
            .filter(t => t.type === 'income')
            .reduce((acc, curr) => acc + Number(curr.amount), 0);

        const expense = filteredTransactions
            .filter(t => t.type === 'expense')
            .reduce((acc, curr) => acc + Number(curr.amount), 0);

        return {
            success: true,
            data: filteredTransactions.slice(0, 50),
            summary: {
                total: income - expense,
                income,
                expense
            }
        };

    } catch (error) {
        console.error('Erro no GET transactions:', error);
        throw createError({ statusCode: 500, statusMessage: 'Erro ao buscar transações' });
    }
});
