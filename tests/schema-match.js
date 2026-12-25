const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const own = Object.hasOwn;
const annotation = () => true;

const types = {
  string: value => typeof value === 'string',
  boolean: value => typeof value === 'boolean',
  number: Number.isFinite,
  integer: Number.isInteger,
  null: value => value === null,
  array: Array.isArray,
  object: isObject
};
const forType = (type, test) => (value, expected, at) => !types[type](value) || test(value, expected, at);
const string = test => forType('string', test);
const number = test => forType('number', test);
const array = test => forType('array', test);
const object = test => forType('object', test);
const unique = values => new Set(values).size === values.length;

const keywords = {
  $schema: annotation, $defs: annotation, title: annotation, description: annotation, then: annotation,
  $ref: (value, path, at) => at.check(value, at.schema.$defs[path.split('/').at(-1)]),
  type: (value, type) => [type].flat().some(name => types[name](value)),
  const: (value, expected) => value === expected,
  enum: (value, allowed) => allowed.includes(value),
  not: (value, rule, at) => !at.check(value, rule),
  if: (value, rule, at) => !at.check(value, rule) || at.check(value, at.rule.then),
  minLength: string((value, limit) => [...value].length >= limit),
  maxLength: string((value, limit) => [...value].length <= limit),
  pattern: string((value, pattern) => new RegExp(pattern, 'u').test(value)),
  minimum: number((value, limit) => value >= limit),
  maximum: number((value, limit) => value <= limit),
  minItems: array((value, limit) => value.length >= limit),
  maxItems: array((value, limit) => value.length <= limit),
  items: array((value, rule, at) => Array.from(value).every(item => at.check(item, rule, value))),
  contains: array((value, rule, at) => Array.from(value).some(item => at.check(item, rule, value))),
  required: object((value, names) => names.every(name => own(value, name))),
  additionalProperties: object((value, allowed, at) => allowed !== false || Object.keys(value).every(name => own(at.rule.properties, name))),
  properties: object((value, rules, at) => Object.entries(rules).every(([name, rule]) => !own(value, name) || at.check(value[name], rule, value))),
  'x-uniqueBy': array((value, name) => unique(value.map(item => item[name]))),
  'x-uniqueChunkIds': array(value => unique(value.flat().map(chunk => chunk.id))),
  'x-oneStoppingStep': array(value => {
    const stopping = value.filter(step => step.stops);
    return stopping.length === 1 && stopping[0].correct && value.some(step => !step.correct);
  }),
  'x-feedbackUnlessCorrect': array((value, _, at) => value.every(option => own(option, 'feedback') !== (option.id === at.parent.correct))),
  'x-optionReference': object((value, name) => value.options.some(option => option.id === value[name])),
  'x-lengthFrom': array((value, name, at) => value.length === at.root[name].length),
  'x-maximumField': number((value, name, at) => value <= at.root[name]),
  'x-dividesField': number((value, name, at) => at.root[name] % value === 0),
  'x-occursOnceIn': string((value, name, at) => typeof at.root[name] === 'string' && at.root[name].split(value).length === 2),
  'x-reference': string((value, path, at) => {
    const [list, name] = path.split('[].');
    return at.root[list].some(item => item[name] === value);
  })
};

export function matches(root, schema) {
  const check = (value, rule, parent) => {
    for (const name of Object.keys(rule)) if (!own(keywords, name)) throw new Error(`Unknown schema keyword: ${name}`);
    const custom = name => name.startsWith('x-');
    const names = Object.keys(rule).sort((a, b) => Number(custom(a)) - Number(custom(b)));
    return names.every(name => keywords[name](value, rule[name], { check, parent, root, rule, schema }));
  };
  return check(root, schema);
}
