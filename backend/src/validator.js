const Ajv = require('ajv');
const addFormats = require('ajv-formats');

const ajv = new Ajv({ strict: false, allErrors: true });
addFormats(ajv);

// JSON Schema Draft-7 meta-schema (simplified but functional)
const metaSchema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  type: 'object',
  required: ['type', 'properties'],
  properties: {
    $schema: { type: 'string' },
    title: { type: 'string' },
    description: { type: 'string' },
    type: { type: 'string', enum: ['object'] },
    properties: { type: 'object' },
    required: { type: 'array', items: { type: 'string' } },
  },
};

const validateMeta = ajv.compile(metaSchema);

function validateSchema(schema) {
  if (!schema || typeof schema !== 'object') {
    return { valid: false, errors: ['Schema must be a non-null object'] };
  }

  const valid = validateMeta(schema);
  if (!valid) {
    const errors = validateMeta.errors.map(
      (e) => `${e.instancePath} ${e.message}`
    );
    return { valid: false, errors };
  }

  return { valid: true, errors: [] };
}

module.exports = { validateSchema };
