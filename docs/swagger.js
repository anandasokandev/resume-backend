const swaggerJSDoc = require('swagger-jsdoc');

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Resume Builder API',
    version: '1.0.0',
    description: 'API documentation for Resume Builder backend',
  },
  servers: [
    {
      url: process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3000}`,
      description: 'Current server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      Project: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          title: { type: 'string' },
          job_position: { type: 'string' },
          company: { type: 'string' },
          job_description: { type: 'string' },
          template_id: { type: 'integer' },
          is_premium: { type: 'boolean' },
          status: { type: 'string' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' }
        }
      },
      Payment: {
        type: 'object',
        properties: {
          order_id: { type: 'string' },
          status: { type: 'string' },
          amount: { type: 'number' }
        }
      },
      Wallet: {
        type: 'object',
        properties: {
          balance: { type: 'number' }
        }
      }
    }
  },
  security: [{ bearerAuth: [] }],
  tags: [
    { name: 'Auth' },
    { name: 'Projects' },
    { name: 'Payments' },
    { name: 'Wallet' },
  ],
};

const options = {
  swaggerDefinition,
  apis: [
    './routes/*.js',
  ],
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = swaggerSpec;


