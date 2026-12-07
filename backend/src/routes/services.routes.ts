import { Router, type Request, type Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

import { requireAuth, requireRole } from '../middleware/auth.middleware';

const prisma = new PrismaClient();

const router = Router();

const createServiceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Service name must be at least 2 characters')
    .max(100, 'Service name is too long (max 100)'),
  description: z.string().trim().max(255, 'Description is too long (max 255)').optional().or(z.literal('')),
  queue_prefix: z
    .string()
    .trim()
    .length(1, 'Queue prefix must be exactly 1 letter')
    .regex(/^[A-Za-z]$/, 'Queue prefix must be a letter (A-Z)'),
  slot_duration_min: z.coerce
    .number()
    .int('Slot duration must be a whole number of minutes')
    .min(5, 'Slot duration must be at least 5 minutes')
    .max(240, 'Slot duration cannot exceed 240 minutes')
    .default(30),
});

const updateServiceSchema = createServiceSchema.partial();

type ServiceRow = {
  id: bigint;
  name: string;
  description: string | null;
  queue_prefix: string;
  slot_duration_min: number;
  is_active: boolean;
};

function serialize(service: ServiceRow) {
  return {
    id: Number(service.id),
    name: service.name,
    description: service.description,
    queue_prefix: service.queue_prefix,
    slot_duration_min: service.slot_duration_min,
    is_active: service.is_active,
  };
}

function validationError(res: Response, parsed: { success: boolean; error?: z.ZodError }) {
  if (parsed.success) return false;
  res.status(400).json({
    message: parsed.error!.issues[0]?.message ?? 'Invalid input',
    errors: parsed.error!.flatten().fieldErrors,
  });
  return true;
}

/**
 * @openapi
 * /api/services:
 *   get:
 *     tags: [Services]
 *     summary: List clinic services
 *     description: >
 *       Requires authentication. Admins and staff see every service (including
 *       deactivated); patients see only active services.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of services
 *       401:
 *         description: Not authenticated
 */
router.get('/', requireAuth, async (req: Request, res: Response) => {
  const showAll = req.user!.role !== 'patient';
  const services = await prisma.services.findMany({
    where: showAll ? {} : { is_active: true },
    orderBy: { name: 'asc' },
  });
  res.json({ services: services.map(serialize) });
});

/**
 * @openapi
 * /api/services/{id}:
 *   get:
 *     tags: [Services]
 *     summary: Get one service
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: The service
 *       401:
 *         description: Not authenticated
 *       404:
 *         description: Service not found
 */
router.get('/:id', requireAuth, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ message: 'Invalid service id' });
    return;
  }
  const service = await prisma.services.findUnique({ where: { id } });
  if (!service) {
    res.status(404).json({ message: 'Service not found' });
    return;
  }
  // Patients must not read deactivated services.
  if (!service.is_active && req.user!.role === 'patient') {
    res.status(404).json({ message: 'Service not found' });
    return;
  }
  res.json({ service: serialize(service) });
});

/**
 * @openapi
 * /api/services:
 *   post:
 *     tags: [Services]
 *     summary: Create a clinic service (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, queue_prefix]
 *             properties:
 *               name:
 *                 type: string
 *                 example: General consultation
 *               description:
 *                 type: string
 *                 example: General outpatient visits
 *               queue_prefix:
 *                 type: string
 *                 example: G
 *               slot_duration_min:
 *                 type: integer
 *                 example: 30
 *     responses:
 *       201:
 *         description: Service created
 *       400:
 *         description: Validation error
 *       401:
 *         description: Not authenticated
 *       403:
 *         description: Not an admin
 *       409:
 *         description: Name or queue prefix already in use
 */
router.post('/', requireAuth, requireRole('admin'), async (req: Request, res: Response) => {
  const parsed = createServiceSchema.safeParse(req.body);
  if (validationError(res, parsed)) return;
  const data = parsed.data!;

  const clash = await prisma.services.findFirst({
    where: { OR: [{ name: data.name }, { queue_prefix: data.queue_prefix.toUpperCase() }] },
    select: { name: true, queue_prefix: true },
  });
  if (clash) {
    const field = clash.name === data.name ? 'name' : 'queue_prefix';
    res
      .status(409)
      .json({ message: `A service with this ${field} already exists`, errors: { [field]: ['Already in use'] } });
    return;
  }

  const service = await prisma.services.create({
    data: {
      name: data.name,
      description: data.description || null,
      queue_prefix: data.queue_prefix.toUpperCase(),
      slot_duration_min: data.slot_duration_min,
    },
  });

  // Audit: important admin action (schema rule f).
  await prisma.audit_logs.create({
    data: {
      actor_user_id: req.user!.id,
      action: 'create_service',
      entity_type: 'service',
      entity_id: service.id,
      new_values: JSON.stringify(serialize(service)),
      ip_address: req.ip,
    },
  });

  res.status(201).json({ service: serialize(service) });
});

/**
 * @openapi
 * /api/services/{id}:
 *   put:
 *     tags: [Services]
 *     summary: Update a clinic service (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               queue_prefix:
 *                 type: string
 *               slot_duration_min:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Service updated
 *       400:
 *         description: Validation error
 *       403:
 *         description: Not an admin
 *       404:
 *         description: Service not found
 *       409:
 *         description: Name or queue prefix already in use
 */
router.put('/:id', requireAuth, requireRole('admin'), async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ message: 'Invalid service id' });
    return;
  }
  const parsed = updateServiceSchema.safeParse(req.body);
  if (validationError(res, parsed)) return;

  const existing = await prisma.services.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ message: 'Service not found' });
    return;
  }
  const data = parsed.data!;
  if (Object.keys(data).length === 0) {
    res.status(400).json({ message: 'No fields to update' });
    return;
  }

  // Uniqueness checks against OTHER rows.
  const or: { name?: string; queue_prefix?: string; id: { not: bigint } }[] = [];
  if (data.name !== undefined) or.push({ name: data.name, id: { not: existing.id } });
  if (data.queue_prefix !== undefined)
    or.push({ queue_prefix: data.queue_prefix.toUpperCase(), id: { not: existing.id } });
  if (or.length > 0) {
    const clash = await prisma.services.findFirst({ where: { OR: or } });
    if (clash) {
      const field = data.name !== undefined && clash.name === data.name ? 'name' : 'queue_prefix';
      res
        .status(409)
        .json({ message: `A service with this ${field} already exists`, errors: { [field]: ['Already in use'] } });
      return;
    }
  }

  const service = await prisma.services.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.description !== undefined ? { description: data.description || null } : {}),
      ...(data.queue_prefix !== undefined ? { queue_prefix: data.queue_prefix.toUpperCase() } : {}),
      ...(data.slot_duration_min !== undefined ? { slot_duration_min: data.slot_duration_min } : {}),
    },
  });

  await prisma.audit_logs.create({
    data: {
      actor_user_id: req.user!.id,
      action: 'update_service',
      entity_type: 'service',
      entity_id: service.id,
      old_values: JSON.stringify(serialize(existing)),
      new_values: JSON.stringify(serialize(service)),
      ip_address: req.ip,
    },
  });

  res.json({ service: serialize(service) });
});

/**
 * @openapi
 * /api/services/{id}/deactivate:
 *   put:
 *     tags: [Services]
 *     summary: Deactivate (or re-activate) a service (admin only)
 *     description: >
 *       Services are never hard-deleted (schema rule e); this flips is_active.
 *       Send { "is_active": false } to deactivate or true to re-activate.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [is_active]
 *             properties:
 *               is_active:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Service status changed
 *       400:
 *         description: Missing is_active
 *       403:
 *         description: Not an admin
 *       404:
 *         description: Service not found
 */
router.put('/:id/deactivate', requireAuth, requireRole('admin'), async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ message: 'Invalid service id' });
    return;
  }
  const isActive = (req.body as { is_active?: boolean })?.is_active;
  if (typeof isActive !== 'boolean') {
    res.status(400).json({ message: 'Send { "is_active": true } or { "is_active": false }' });
    return;
  }

  const existing = await prisma.services.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ message: 'Service not found' });
    return;
  }

  const service = await prisma.services.update({ where: { id }, data: { is_active: isActive } });

  await prisma.audit_logs.create({
    data: {
      actor_user_id: req.user!.id,
      action: isActive ? 'activate_service' : 'deactivate_service',
      entity_type: 'service',
      entity_id: service.id,
      old_values: JSON.stringify({ is_active: existing.is_active }),
      new_values: JSON.stringify({ is_active: service.is_active }),
      ip_address: req.ip,
    },
  });

  res.json({ service: serialize(service) });
});

export default router;
