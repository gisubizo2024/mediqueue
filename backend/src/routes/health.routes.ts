import { Router } from 'express';

const router = Router();

/**
 * @openapi
 * /api/health:
 *   get:
 *     tags: [Health]
 *     summary: Check service health
 *     description: Returns the operational status of the MediQueue backend.
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthResponse'
 */
router.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'mediqueue-backend',
    timestamp: new Date().toISOString(),
  });
});

export default router;
