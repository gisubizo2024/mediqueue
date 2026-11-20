import bcrypt from 'bcryptjs';
import { Router, type Request, type Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

import { env } from '../config/env';
import { requireAuth, signToken } from '../middleware/auth.middleware';

const prisma = new PrismaClient();

const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 10;

const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  phone: z
    .string()
    .trim()
    .max(20, 'Phone number is too long')
    .regex(/^[0-9+\-\s()]+$/, 'Phone number contains invalid characters')
    .optional()
    .or(z.literal('')),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(255),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

function serializeUser(user: {
  id: bigint;
  email: string;
  role: string;
  status: string;
  must_change_password: boolean;
}) {
  return {
    id: Number(user.id),
    email: user.email,
    role: user.role,
    status: user.status,
    must_change_password: user.must_change_password,
  };
}

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a patient account
 *     description: >
 *       Public endpoint. Always creates role = 'patient' regardless of what the
 *       request body contains; staff accounts can only be created by an admin.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [full_name, email, password]
 *             properties:
 *               full_name:
 *                 type: string
 *                 example: Alex Lane
 *               phone:
 *                 type: string
 *                 example: "+1 202 555 0148"
 *               email:
 *                 type: string
 *                 example: alex@example.com
 *               password:
 *                 type: string
 *                 example: Str0ngPass!
 *     responses:
 *       201:
 *         description: Account created, returns JWT and user
 *       400:
 *         description: Validation error
 *       409:
 *         description: Email already registered
 */
export async function register(req: Request, res: Response): Promise<void> {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message ?? 'Invalid input',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }
  const { full_name, phone, email, password } = parsed.data;

  const existing = await prisma.users.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    res.status(409).json({ message: 'An account with this email already exists' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);

  // Registration always creates a patient account. Role is NEVER read from the request.
  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.users.create({
      data: {
        email,
        password_hash: passwordHash,
        role: 'patient',
        status: 'active',
      },
      select: { id: true, email: true, role: true, status: true, must_change_password: true },
    });
    await tx.patients.create({
      data: { user_id: created.id, full_name, phone: phone || null },
    });
    return created;
  });

  const token = signToken({
    id: user.id,
    email: user.email,
    role: user.role as 'patient',
  });
  res.status(201).json({ token, user: serializeUser(user) });
}

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Log in (patients, doctors, receptionists and admins)
 *     description: >
 *       Returns a JWT after checking credentials. Accounts are temporarily
 *       locked after 5 failed attempts. Deactivated accounts cannot log in.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 example: admin@mediqueue.demo
 *               password:
 *                 type: string
 *                 example: Admin123!
 *     responses:
 *       200:
 *         description: Logged in, returns JWT and user
 *       401:
 *         description: Invalid credentials or account locked
 *       403:
 *         description: Account deactivated
 */
export async function login(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message ?? 'Invalid input',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }
  const { email, password } = parsed.data;

  const user = await prisma.users.findUnique({ where: { email } });
  // Same generic message for unknown email and wrong password (no account enumeration).
  const invalid = { message: 'Invalid email or password' };
  if (!user) {
    res.status(401).json(invalid);
    return;
  }

  if (user.locked_until && user.locked_until > new Date()) {
    const minutes = Math.ceil((user.locked_until.getTime() - Date.now()) / 60000);
    res.status(401).json({
      message: `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
    });
    return;
  }

  if (user.status !== 'active') {
    res.status(403).json({ message: 'This account has been deactivated. Contact the clinic.' });
    return;
  }

  const passwordOk = await bcrypt.compare(password, user.password_hash);
  if (!passwordOk) {
    const failed = user.failed_login_attempts + 1;
    const lockedUntil = failed >= MAX_FAILED_LOGINS ? new Date(Date.now() + LOCK_MINUTES * 60000) : null;
    await prisma.users.update({
      where: { id: user.id },
      data: { failed_login_attempts: failed, locked_until: lockedUntil },
    });
    if (lockedUntil) {
      res.status(401).json({
        message: `Too many failed attempts. Account locked for ${LOCK_MINUTES} minutes.`,
      });
      return;
    }
    res.status(401).json(invalid);
    return;
  }

  await prisma.users.update({
    where: { id: user.id },
    data: { failed_login_attempts: 0, locked_until: null, last_login_at: new Date() },
  });

  const token = signToken({
    id: user.id,
    email: user.email,
    role: user.role as 'patient' | 'receptionist' | 'doctor' | 'admin',
  });
  res.json({ token, user: serializeUser(user) });
}

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get the authenticated user's profile
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user with role profile name
 *       401:
 *         description: Not authenticated
 */
export async function me(req: Request, res: Response): Promise<void> {
  const user = await prisma.users.findUnique({
    where: { id: req.user!.id },
    select: { id: true, email: true, role: true, status: true, must_change_password: true },
  });
  if (!user) {
    res.status(401).json({ message: 'Invalid or expired session. Please log in again.' });
    return;
  }

  let full_name: string | null = null;
  if (user.role === 'patient') {
    const p = await prisma.patients.findUnique({
      where: { user_id: user.id },
      select: { full_name: true },
    });
    full_name = p?.full_name ?? null;
  } else if (user.role === 'doctor') {
    const d = await prisma.doctors.findUnique({
      where: { user_id: user.id },
      select: { full_name: true },
    });
    full_name = d?.full_name ?? null;
  } else {
    const s = await prisma.staff_profiles.findUnique({
      where: { user_id: user.id },
      select: { full_name: true },
    });
    full_name = s?.full_name ?? null;
  }

  res.json({ user: { ...serializeUser(user), full_name } });
}

const router = Router();
router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, me);

export default router;
