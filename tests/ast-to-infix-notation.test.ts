import { assertEquals } from "@std/assert";
import * as ast from "../src/ast.ts";

Deno.test("formats a negated variable", () => {
  // Arrange
  const expression = new ast.NegNode(new ast.VarNode("x"));

  // Act
  const result = ast.toInfixNotation(expression);

  // Assert
  assertEquals(result, "-x");
});

Deno.test("formats binary operations", () => {
  // Arrange
  const x = new ast.VarNode("x");
  const y = new ast.VarNode("y");
  const expressions = [
    new ast.AddNode(x, y),
    new ast.SubNode(x, y),
    new ast.MulNode(x, y),
    new ast.DivNode(x, y),
  ];

  // Act
  const results = expressions.map(ast.toInfixNotation);

  // Assert
  assertEquals(results, ["x + y", "x - y", "x * y", "x / y"]);
});

Deno.test("parenthesizes binary operations used as operands", () => {
  // Arrange
  const expression = new ast.MulNode(
    new ast.AddNode(new ast.VarNode("x"), new ast.ConstNode(1)),
    new ast.SubNode(new ast.VarNode("y"), new ast.ConstNode(2)),
  );

  // Act
  const result = ast.toInfixNotation(expression);

  // Assert
  assertEquals(result, "(x + 1) * (y - 2)");
});

Deno.test("formats function operations", () => {
  // Arrange
  const expressions = [
    new ast.SinNode(new ast.VarNode("x")),
    new ast.CosNode(new ast.VarNode("y")),
    new ast.LogNode(new ast.ConstNode(2)),
  ];

  // Act
  const results = expressions.map(ast.toInfixNotation);

  // Assert
  assertEquals(results, ["sin(x)", "cos(y)", "log(2)"]);
});

Deno.test("parenthesizes a binary expression inside negation", () => {
  // Arrange
  const expression = new ast.NegNode(
    new ast.AddNode(new ast.VarNode("x"), new ast.ConstNode(1)),
  );

  // Act
  const result = ast.toInfixNotation(expression);

  // Assert
  assertEquals(result, "-(x + 1)");
});
