// Lint rules. The strict part guards determinism: the simulation may only use arithmetic that every browser rounds the same way.
// ECMAScript lets engines approximate sin, cos, exp, pow and friends: https://tc39.es/ecma262/#sec-function-properties-of-the-math-object
import tseslint from 'typescript-eslint';

const exactMath = ['abs', 'min', 'max', 'floor', 'ceil', 'round', 'trunc', 'sign', 'sqrt', 'fround', 'imul', 'PI'];
const onlyExact = [
  { selector: "BinaryExpression[operator='**'], AssignmentExpression[operator='**=']", message: '** is not reproducible across browsers; use dmath.pow.' },
  { selector: `MemberExpression[object.name='Math']:not([property.name=/^(${exactMath.join('|')})$/])`, message: 'Only exact Math functions are allowed here; use dmath.' },
];

export default tseslint.config(
  { ignores: ['dist', 'research/raw', 'node_modules'] },
  ...tseslint.configs.recommended,
  { rules: { '@typescript-eslint/no-explicit-any': 'error', '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }] } },
  // Playing a demo and changing sliders must come out the same everywhere too, but these files may look at the clock.
  { files: ['src/hands/**/*.ts', 'src/finder/**/*.ts'], rules: { 'no-restricted-syntax': ['error', ...onlyExact] } },
  {
    files: ['src/sim/**/*.ts', 'src/forms/**/*.ts', 'src/finder/bot.ts'],
    rules: {
      'no-restricted-syntax': ['error', ...onlyExact,
        { selector: "MemberExpression[object.name='Date'], NewExpression[callee.name='Date'], MemberExpression[object.name='performance']", message: 'The simulation must not read a real clock.' },
      ],
      'no-restricted-globals': ['error', 'window', 'document', 'requestAnimationFrame', 'localStorage'],
    },
  },
);
