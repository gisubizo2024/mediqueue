import { Router } from 'express';

import healthRouter from './health.routes';
import authRouter from './auth.routes';

const router = Router();

router.use('/health', healthRouter);
router.use('/auth', authRouter);

// Feature routers will be mounted here as they are implemented:
// router.use('/auth', authRouter);
// router.use('/users', usersRouter);
// router.use('/doctors', doctorsRouter);
// router.use('/services', servicesRouter);
// router.use('/appointments', appointmentsRouter);
// router.use('/queue', queueRouter);
// router.use('/reports', reportsRouter);

export default router;
