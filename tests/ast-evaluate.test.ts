import { assertEquals } from "@std/assert";
import * as ast from "../src/ast.ts";

Deno.test("resolves a variable from the environment", () => {
  // Arrange
  const expr = new ast.VarNode("x");
  const environment = { x: 10 };

  // Act
  const result = ast.evaluate(expr, environment);

  // Assert
  assertEquals(result, 10);
});

Deno.test("adds a constant to a variable", () => {
  // Arrange
  const expr = new ast.AddNode(
    new ast.VarNode("x"),
    new ast.ConstNode(1),
  );

  const environment = { x: 10 };

  // Act
  const result = ast.evaluate(expr, environment);

  // Assert
  assertEquals(result, 11);
});
