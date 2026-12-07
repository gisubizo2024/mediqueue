import { Router } from 'express';

import healthRouter from './health.routes';
import authRouter from './auth.routes';
import servicesRouter from './services.routes';

const router = Router();

router.use('/health', healthRouter);
router.use('/auth', authRouter);
router.use('/services', servicesRouter);

// Feature routers will be mounted here as they are implemented:
// router.use('/users', usersRouter);
// router.use('/doctors', doctorsRouter);
// router.use('/appointments', appointmentsRouter);
// router.use('/queue', queueRouter);
// router.use('/reports', reportsRouter);

export default router;
