import { types } from '@babel/core';
import { babelTransformExpression } from './babel-transform';

type StateSetterTransformer = ({
  path,
  propertyName,
}: {
  path: babel.NodePath<types.AssignmentExpression>;
  propertyName: string;
}) => types.CallExpression;

const isStateMember = (node: types.Node): node is types.MemberExpression =>
  types.isMemberExpression(node) &&
  types.isIdentifier(node.object) &&
  // TODO: utillity to properly trace this reference to the beginning
  node.object.name === 'state';

const LOGICAL_OPERATORS = ['||', '&&', '??'];

/**
 * Turns a compound assignment such as `state.n *= a + b` into the plain
 * assignment `state.n = state.n * (a + b)`, so that the setter receives the
 * new value rather than only the right-hand side.
 */
export const expandCompoundAssignment = (node: types.AssignmentExpression) => {
  if (node.operator === '=') {
    return;
  }
  const operator = node.operator.slice(0, -1);
  const left = types.cloneNode(node.left as types.MemberExpression);
  node.right = LOGICAL_OPERATORS.includes(operator)
    ? types.logicalExpression(operator as types.LogicalExpression['operator'], left, node.right)
    : types.binaryExpression(operator as types.BinaryExpression['operator'], left, node.right);
  node.operator = '=';
};

/**
 * Finds instances of state being set in `value`, and transforms them using the
 * provided `transformer`.
 */
export const transformStateSetters = ({
  value,
  transformer,
}: {
  value: string;
  transformer: StateSetterTransformer;
}) =>
  babelTransformExpression(value, {
    AssignmentExpression(path) {
      const { node } = path;
      if (isStateMember(node.left)) {
        expandCompoundAssignment(node);
        // TODO: ultimately support other property access like strings
        const propertyName = (node.left.property as types.Identifier).name;
        const newExpression = transformer({ path, propertyName });
        path.replaceWith(newExpression);
      }
    },
    UpdateExpression(path) {
      const { node } = path;
      // the setter of a dynamic key such as `state[key]++` is not known here
      if (isStateMember(node.argument) && !node.argument.computed) {
        // `state.count++` -> `state.count = state.count + 1`, which the
        // `AssignmentExpression` visitor then turns into a setter call.
        path.replaceWith(
          types.assignmentExpression(
            '=',
            types.cloneNode(node.argument),
            types.binaryExpression(
              node.operator === '++' ? '+' : '-',
              types.cloneNode(node.argument),
              types.numericLiteral(1),
            ),
          ),
        );
      }
    },
  });
