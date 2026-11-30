import { assertEquals, assertInstanceOf } from "@std/assert";
import * as ast from "../src/ast.ts";

Deno.test("adds constants across two levels", () => {
  // Arrange
  const expr = new ast.AddNode(
    new ast.ConstNode(3),
    new ast.AddNode(
      new ast.ConstNode(1),
      new ast.ConstNode(3),
    ),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.ConstNode);
  assertEquals(result.value, 7);
});

Deno.test("removes zero from the left side of addition", () => {
  // Arrange
  const expr = new ast.AddNode(
    new ast.ConstNode(0),
    new ast.VarNode("x"),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.VarNode);
  assertEquals(result.name, "x");
});

Deno.test("removes zero from the right side of addition", () => {
  // Arrange
  const expr = new ast.AddNode(
    new ast.VarNode("x"),
    new ast.ConstNode(0),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.VarNode);
  assertEquals(result.name, "x");
});

Deno.test("removes one from the left side of multiplication", () => {
  // Arrange
  const expr = new ast.MulNode(
    new ast.ConstNode(1),
    new ast.VarNode("x"),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.VarNode);
  assertEquals(result.name, "x");
});

Deno.test("removes one from the right side of multiplication", () => {
  // Arrange
  const expr = new ast.MulNode(
    new ast.VarNode("x"),
    new ast.ConstNode(1),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.VarNode);
  assertEquals(result.name, "x");
});

Deno.test("removes zero from the right side of subtraction", () => {
  // Arrange
  const expr = new ast.SubNode(
    new ast.VarNode("x"),
    new ast.ConstNode(0),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.VarNode);
  assertEquals(result.name, "x");
});

Deno.test("removes one from the right side of division", () => {
  // Arrange
  const expr = new ast.DivNode(
    new ast.VarNode("x"),
    new ast.ConstNode(1),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.VarNode);
  assertEquals(result.name, "x");
});

Deno.test("folds multiplication with zero on the left", () => {
  // Arrange
  const expr = new ast.MulNode(
    new ast.ConstNode(0),
    new ast.VarNode("x"),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.ConstNode);
  assertEquals(result.value, 0);
});

Deno.test("folds multiplication with zero on the right", () => {
  // Arrange
  const expr = new ast.MulNode(
    new ast.VarNode("x"),
    new ast.ConstNode(0),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.ConstNode);
  assertEquals(result.value, 0);
});

Deno.test("folds subtraction of a variable from itself", () => {
  // Arrange
  const expr = new ast.SubNode(
    new ast.VarNode("x"),
    new ast.VarNode("x"),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.ConstNode);
  assertEquals(result.value, 0);
});

Deno.test("folds double negation", () => {
  // Arrange
  const expr = new ast.NegNode(
    new ast.NegNode(new ast.VarNode("x")),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.VarNode);
  assertEquals(result.name, "x");
  assertEquals(ast.count(result), ast.count(expr) - 2);
});

Deno.test("folds addition of a negated operand as subtraction", () => {
  // Arrange
  const expr = new ast.AddNode(
    new ast.VarNode("x"),
    new ast.NegNode(new ast.VarNode("y")),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.SubNode);
  assertInstanceOf(result.left, ast.VarNode);
  assertEquals(result.left.name, "x");
  assertInstanceOf(result.right, ast.VarNode);
  assertEquals(result.right.name, "y");
  assertEquals(ast.count(result), ast.count(expr) - 1);
});

Deno.test("folds subtraction of a negated operand as addition", () => {
  // Arrange
  const expr = new ast.SubNode(
    new ast.VarNode("x"),
    new ast.NegNode(new ast.VarNode("y")),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.AddNode);
  assertInstanceOf(result.left, ast.VarNode);
  assertEquals(result.left.name, "x");
  assertInstanceOf(result.right, ast.VarNode);
  assertEquals(result.right.name, "y");
  assertEquals(ast.count(result), ast.count(expr) - 1);
});

Deno.test("continues simplifying after a descendant rewrite", () => {
  // Arrange
  const expr = new ast.AddNode(
    new ast.SubNode(
      new ast.VarNode("x"),
      new ast.VarNode("x"),
    ),
    new ast.ConstNode(2),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.ConstNode);
  assertEquals(result.value, 2);
});

Deno.test("folds division with a zero numerator", () => {
  // Arrange
  const expr = new ast.DivNode(
    new ast.ConstNode(0),
    new ast.VarNode("x"),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.ConstNode);
  assertEquals(result.value, 0);
});

Deno.test("folds negation of a constant", () => {
  // Arrange
  const expr = new ast.NegNode(new ast.ConstNode(3));

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.ConstNode);
  assertEquals(result.value, -3);
});

Deno.test("folds sine of a constant", () => {
  // Arrange
  const expr = new ast.SinNode(new ast.ConstNode(0));

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.ConstNode);
  assertEquals(result.value, 0);
});

Deno.test("folds cosine of a constant", () => {
  // Arrange
  const expr = new ast.CosNode(new ast.ConstNode(0));

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.ConstNode);
  assertEquals(result.value, 1);
});

Deno.test("folds logarithm of a constant", () => {
  // Arrange
  const expr = new ast.LogNode(new ast.ConstNode(2));

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.ConstNode);
  assertEquals(result.value, Math.log(2 + 1e-7));
});

Deno.test("simplifies a nested expression recursively", () => {
  // Arrange
  const expr = new ast.AddNode(
    new ast.MulNode(
      new ast.SubNode(new ast.VarNode("x"), new ast.VarNode("x")),
      new ast.VarNode("y"),
    ),
    new ast.DivNode(
      new ast.SinNode(
        new ast.AddNode(new ast.ConstNode(1), new ast.ConstNode(1)),
      ),
      new ast.NegNode(
        new ast.SubNode(new ast.ConstNode(5), new ast.ConstNode(6)),
      ),
    ),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.ConstNode);
  assertEquals(result.value, Math.sin(2));
});

Deno.test("folds division of a variable by itself", () => {
  // Arrange
  const expr = new ast.DivNode(
    new ast.VarNode("x"),
    new ast.VarNode("x"),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.ConstNode);
  assertEquals(result.value, 1);
});

Deno.test("does not fold subtraction of different variables", () => {
  // Arrange
  const expr = new ast.SubNode(
    new ast.VarNode("x"),
    new ast.VarNode("y"),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.SubNode);
  assertEquals(ast.evaluate(result, { x: 5, y: 2 }), 3);
});

Deno.test("preserves protected division by zero", () => {
  // Arrange
  const expr = new ast.DivNode(
    new ast.VarNode("x"),
    new ast.ConstNode(0),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.DivNode);
  assertEquals(ast.evaluate(result, { x: 2 }), 2 / 1e-7);
});
