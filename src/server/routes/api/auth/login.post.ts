import { defineEventHandler, readBody } from 'h3';
import { prisma } from '../../../../server/lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

interface LoginBody {
    email: string;
    password: string;
}

// Em produção, use process.env.JWT_SECRET
const SECRET_KEY = process.env['JWT_SECRET'] || 'chave-secreta-padrao-dev';

export default defineEventHandler(async (event) => {
    try {
        const body = await readBody<LoginBody>(event);

        if (!body.email || !body.password) {
            return {
                success: false,
                message: 'Email e senha são obrigatórios'
            };
        }

        const usuario = await prisma.user.findUnique({
            where: { email: body.email }
        });

        if (!usuario) {
            return {
                success: false,
                message: 'Credenciais inválidas'
            };
        }

        const senhaValida = await bcrypt.compare(body.password, usuario.password);

        if (!senhaValida) {
            return {
                success: false,
                message: 'Credenciais inválidas'
            };
        }

        // --- GERAÇÃO DO TOKEN ---
        const token = jwt.sign(
            {
                userId: usuario.id,
                email: usuario.email
            },
            SECRET_KEY,
            { expiresIn: '7d' } // Token expira em 7 dias
        );

        return {
            success: true,
            message: 'Login realizado com sucesso!',
            token, // Retornando o token aqui
            user: {
                id: usuario.id,
                email: usuario.email,
                name: usuario.name
            }
        };
    } catch (error) {
        console.error('Erro ao fazer login:', error);
        return {
            success: false,
            message: 'Erro interno ao fazer login'
        };
    }
});
