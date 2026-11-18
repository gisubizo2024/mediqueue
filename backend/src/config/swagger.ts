import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import type { Express } from 'express';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'MediQueue API',
      version: '1.0.0',
      description:
        'Clinic Appointment and Queue Management Platform REST API. Use this documentation to explore and test all endpoints. All patient records used in development and demos must be fictional.',
      contact: {
        name: 'Team Beta — DSE Intango TSS',
      },
      license: {
        name: 'ISC',
      },
    },
    servers: [
      {
        url: 'http://localhost:4000',
        description: 'Local development server',
      },
    ],
    tags: [
      { name: 'Health', description: 'Service health and status' },
      { name: 'Auth', description: 'Authentication and account management' },
      { name: 'Users', description: 'User and staff account management' },
      { name: 'Doctors', description: 'Doctor profiles and availability' },
      { name: 'Services', description: 'Clinic service categories' },
      { name: 'Appointments', description: 'Appointment booking and management' },
      { name: 'Queue', description: 'Reception check-in and queue management' },
      { name: 'Reports', description: 'Operational reports and analytics' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT access token obtained from the login endpoint.',
        },
      },
      schemas: {
        ErrorResponse: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'Route not found' },
          },
        },
        HealthResponse: {
          type: 'object',
          properties: {
            status: { type: 'string', example: 'ok' },
            service: { type: 'string', example: 'mediqueue-backend' },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  },
  apis: ['./src/routes/*.ts', './src/controllers/*.ts'],
};

export const openapiSpec = swaggerJsdoc(options);

const swaggerUiOptions: swaggerUi.SwaggerUiOptions = {
  customCss: `
    .swagger-ui .topbar { background-color: #1d4ed8; }
    .swagger-ui .topbar .link { color: #ffffff; }
    .swagger-ui .info .title { color: #1d4ed8; }
    .swagger-ui .opblock.opblock-get .opblock-summary-method { background: #2563eb; }
    .swagger-ui .opblock.opblock-post .opblock-summary-method { background: #16a34a; }
    .swagger-ui .opblock.opblock-put .opblock-summary-method { background: #d97706; }
    .swagger-ui .opblock.opblock-delete .opblock-summary-method { background: #dc2626; }
    body { background-color: #f8fafc; }
  `,
  customSiteTitle: 'MediQueue API Docs',
  customfavIcon: '/favicon.ico',
};

export function setupSwagger(app: Express): void {
  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(openapiSpec, swaggerUiOptions),
  );

  // Expose the raw OpenAPI JSON for tooling/clients
  app.get('/api-docs.json', (_req, res) => {
    res.json(openapiSpec);
  });
}
