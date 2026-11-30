import { assertEquals, assertInstanceOf } from "@std/assert";
import * as ast from "../src/ast.ts";

Deno.test("adds two constants", () => {
  // Arrange
  const expr = new ast.AddNode(
    new ast.ConstNode(3),
    new ast.ConstNode(4),
  );

  // Act
  const result = ast.simplify(expr);

  // Assert
  assertInstanceOf(result, ast.ConstNode);
  assertEquals(result.value, 7);
});
