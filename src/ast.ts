const SAFETY_EPSILON = 1e-7;

export type Environment = Record<string, number>;

export class Node {
  #children;

  constructor(children: readonly Node[]) {
    this.#children = children;
  }

  get children() {
    return this.#children;
  }
}

abstract class BinaryOperationNode extends Node {
  constructor(left: Node, right: Node) {
    super([left, right]);
  }

  get left() {
    return this.children[0];
  }

  get right() {
    return this.children[1];
  }

  abstract apply(left: number, right: number): number;

  abstract withChildren(left: Node, right: Node): BinaryOperationNode;
}

export class AddNode extends BinaryOperationNode {
  override apply(left: number, right: number) {
    return left + right;
  }

  override withChildren(left: Node, right: Node): AddNode {
    return new AddNode(left, right);
  }
}

export class SubNode extends BinaryOperationNode {
  override apply(left: number, right: number) {
    return left - right;
  }

  override withChildren(left: Node, right: Node): SubNode {
    return new SubNode(left, right);
  }
}

export class MulNode extends BinaryOperationNode {
  override apply(left: number, right: number) {
    return left * right;
  }

  override withChildren(left: Node, right: Node): MulNode {
    return new MulNode(left, right);
  }
}

export class DivNode extends BinaryOperationNode {
  override apply(left: number, right: number) {
    if (left === 0) {
      return 0;
    }

    return left / (right ? right : SAFETY_EPSILON);
  }

  override withChildren(left: Node, right: Node): DivNode {
    return new DivNode(left, right);
  }
}

abstract class UnaryOperationNode extends Node {
  constructor(operand: Node) {
    super([operand]);
  }

  get operand() {
    return this.children[0];
  }

  abstract apply(operand: number): number;

  abstract withChildren(operand: Node): UnaryOperationNode;
}

export class NegNode extends UnaryOperationNode {
  override apply(operand: number): number {
    return -operand;
  }

  override withChildren(operand: Node): NegNode {
    return new NegNode(operand);
  }
}

export class SinNode extends UnaryOperationNode {
  override apply(operand: number): number {
    return Math.sin(operand);
  }

  override withChildren(operand: Node): SinNode {
    return new SinNode(operand);
  }
}

export class CosNode extends UnaryOperationNode {
  override apply(operand: number): number {
    return Math.cos(operand);
  }

  override withChildren(operand: Node): CosNode {
    return new CosNode(operand);
  }
}

export class LogNode extends UnaryOperationNode {
  override apply(operand: number): number {
    return Math.log(Math.abs(operand) + SAFETY_EPSILON);
  }

  override withChildren(operand: Node): LogNode {
    return new LogNode(operand);
  }
}

export class ConstNode extends Node {
  #value;

  constructor(value: number) {
    super([]);
    this.#value = value;
  }

  get value() {
    return this.#value;
  }
}

export class VarNode extends Node {
  #name;

  constructor(name: string) {
    super([]);
    this.#name = name;
  }

  get name() {
    return this.#name;
  }
}

/**
 * Folds an operation that only contains constants into a single constant.
 *
 * Example: `+ 1 2` becomes `3`
 */
export function foldConstant(node: Node): Node {
  if (
    node instanceof BinaryOperationNode &&
    node.left instanceof ConstNode &&
    node.right instanceof ConstNode
  ) {
    return new ConstNode(node.apply(node.left.value, node.right.value));
  }

  if (
    node instanceof UnaryOperationNode &&
    node.operand instanceof ConstNode
  ) {
    return new ConstNode(node.apply(node.operand.value));
  }

  return node;
}

/**
 * Folds an operation that would evaluate to zero into the constant zero.
 *
 * Example: `- x x` becomes `0`
 */
export function foldZeroIdentity(node: Node): Node {
  if (node instanceof MulNode) {
    if (
      (node.left instanceof ConstNode && node.left.value === 0) ||
      (node.right instanceof ConstNode && node.right.value === 0)
    ) {
      return new ConstNode(0);
    }
  } else if (node instanceof SubNode) {
    if (
      node.left instanceof VarNode &&
      node.right instanceof VarNode &&
      node.left.name === node.right.name
    ) {
      return new ConstNode(0);
    }
  } else if (node instanceof DivNode) {
    if (node.left instanceof ConstNode && node.left.value === 0) {
      return new ConstNode(0);
    }
  }

  return node;
}

/**
 * Folds an operation that uses its identity element.
 *
 * Example: `* 1 x` becomes `x`
 */
export function foldIdentityElement(node: Node): Node {
  if (node instanceof AddNode) {
    if (node.left instanceof ConstNode && node.left.value === 0) {
      return node.right;
    }

    if (node.right instanceof ConstNode && node.right.value === 0) {
      return node.left;
    }
  } else if (node instanceof MulNode) {
    if (node.left instanceof ConstNode && node.left.value === 1) {
      return node.right;
    }

    if (node.right instanceof ConstNode && node.right.value === 1) {
      return node.left;
    }
  } else if (node instanceof SubNode) {
    if (node.right instanceof ConstNode && node.right.value === 0) {
      return node.left;
    }
  } else if (node instanceof DivNode) {
    if (node.right instanceof ConstNode && node.right.value === 1) {
      return node.left;
    }
  }

  return node;
}

/**
 * Traverses the AST applying `func` to every node, replacing the original node
 * with its return.
 */
export function transform(root: Node, func: (node: Node) => Node): Node {
  if (root instanceof BinaryOperationNode) {
    const newLeft = transform(root.left, func);
    const newRight = transform(root.right, func);
    const newRoot = root.withChildren(newLeft, newRight);

    return func(newRoot);
  }

  if (root instanceof UnaryOperationNode) {
    const newOperand = transform(root.operand, func);
    const newRoot = root.withChildren(newOperand);

    return func(newRoot);
  }

  return func(root);
}

export function simplify(root: Node, maxIterations = 10): Node {
  let previousCount = 0;
  let currentCount = 0;

  do {
    previousCount = count(root);

    root = transform(root, foldConstant);
    root = transform(root, foldIdentityElement);
    root = transform(root, foldZeroIdentity);

    currentCount = count(root);
  } while (previousCount !== currentCount && maxIterations-- > 0);

  return root;
}

export function count(root: Node): number {
  if (root instanceof BinaryOperationNode) {
    return 1 + count(root.left) + count(root.right);
  }

  if (root instanceof UnaryOperationNode) {
    return 1 + count(root.operand);
  }

  return 1;
}

export function toArray(root: Node): Node[] {
  if (root instanceof BinaryOperationNode) {
    return [root, ...toArray(root.left), ...toArray(root.right)];
  }

  if (root instanceof UnaryOperationNode) {
    return [root, ...toArray(root.operand)];
  }

  return [root];
}

export function replaceSubtree(root: Node, oldNode: Node, newNode: Node): Node {
  if (root === oldNode) {
    return newNode;
  }

  if (root instanceof BinaryOperationNode) {
    const newLeft = replaceSubtree(root.left, oldNode, newNode);
    const newRight = replaceSubtree(root.right, oldNode, newNode);

    if (newLeft !== root.left || newRight !== root.right) {
      return root.withChildren(newLeft, newRight);
    }
  } else if (root instanceof UnaryOperationNode) {
    const newOperand = replaceSubtree(root.operand, oldNode, newNode);

    if (newOperand !== root.operand) {
      return root.withChildren(newOperand);
    }
  }

  return root;
}

/**
 * Evaluates the expression applying the values from `environment`.
 */
export function evaluate(root: Node, environment: Environment): number {
  if (root instanceof ConstNode) {
    return root.value;
  }

  if (root instanceof VarNode) {
    return environment[root.name];
  }

  if (root instanceof BinaryOperationNode) {
    const leftValue = evaluate(root.left, environment);
    const rightValue = evaluate(root.right, environment);

    return root.apply(leftValue, rightValue);
  }

  if (root instanceof UnaryOperationNode) {
    const value = evaluate(root.operand, environment);

    return root.apply(value);
  }

  throw new Error(
    `Unknown node of type ${typeof root}: ${root?.constructor?.name}`,
  );
}

export function toInfixNotation(root: Node): string {
  const addParenthesisIfNecessary = (node: Node) => {
    const str = toInfixNotation(node);

    if (node instanceof BinaryOperationNode || node instanceof NegNode) {
      return `(${str})`;
    }

    return str;
  };

  if (root instanceof ConstNode) {
    return `${root.value}`;
  }

  if (root instanceof VarNode) {
    return root.name;
  }

  if (root instanceof BinaryOperationNode) {
    const left = addParenthesisIfNecessary(root.left);
    const right = addParenthesisIfNecessary(root.right);

    switch (root.constructor) {
      case AddNode:
        return `${left} + ${right}`;
      case SubNode:
        return `${left} - ${right}`;
      case MulNode:
        return `${left} * ${right}`;
      case DivNode:
        return `${left} / ${right}`;
    }
  }

  if (root instanceof UnaryOperationNode) {
    const child = toInfixNotation(root.operand);

    switch (root.constructor) {
      case NegNode:
        return "-" + addParenthesisIfNecessary(root.operand);
      case SinNode:
        return `sin(${child})`;
      case CosNode:
        return `cos(${child})`;
      case LogNode:
        return `log(${child})`;
    }
  }

  throw new Error(
    `Unknown node of type ${typeof root}: ${root?.constructor?.name}`,
  );
}
