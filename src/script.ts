import * as ast from "./ast.ts";
import * as e from "./evolution.ts";

const environment = {
  x: 6,
  y: 9,
};

const nodes: ast.Node[] = [];

for (let i = 0; i < 1_000; i += 1) {
  if (Math.random() <= 0.7) {
    nodes.push(new ast.ConstNode(parseInt(`${Math.random() * 100}`)));
  } else if ((Math.random() <= 0.5)) {
    nodes.push(new ast.VarNode("x"));
  } else {
    nodes.push(new ast.VarNode("y"));
  }
}

while (nodes.length > 1) {
  let count = nodes.length;

  while (count >= 2) {
    const left = nodes.shift();
    const right = nodes.shift();

    count -= 2;

    switch (Math.floor(Math.random() * 10) % 4) {
      case 0:
        nodes.push(new ast.AddNode(left!, right!));
        break;

      case 1:
        nodes.push(new ast.SubNode(left!, right!));
        break;

      case 2:
        nodes.push(new ast.MulNode(left!, right!));
        break;

      case 3:
        nodes.push(new ast.DivNode(left!, right!));
        break;

      default:
        throw new Error("Opsie");
    }
  }
}

let avg = 0;

console.time();

for (let i = 0; i < 10_000; i += 1) {
  avg += ast.evaluate(nodes[0], environment);
}

console.timeEnd();

console.log(ast.count(nodes[0]));
console.log(ast.evaluate(nodes[0], environment), avg / 10_000);

console.log("-------------------");

const hugeSimplified = ast.simplify(nodes[0]);
console.log(ast.count(hugeSimplified));
console.log(ast.evaluate(hugeSimplified, environment));

console.log("-------------------");

const incrementExpr = new ast.AddNode(
  new ast.VarNode("x"),
  new ast.ConstNode(1),
);
console.log(ast.evaluate(incrementExpr, environment));

console.log("-------------------");

const simplificationExpr = new ast.AddNode(
  new ast.ConstNode(30),
  new ast.SubNode(
    new ast.ConstNode(1),
    new ast.SubNode(
      new ast.VarNode("x"),
      new ast.VarNode("x"),
    ),
  ),
);

console.log(simplificationExpr, ast.evaluate(simplificationExpr, environment));
const simplifiedExpr = ast.simplify(simplificationExpr);
console.log(simplifiedExpr, ast.evaluate(simplifiedExpr, environment));

console.log("-------------------");
console.log("evolução");

// f(x) = 3x + 50
const dataset1 = [
  new e.DatasetItem({ x: -10 }, 20),
  new e.DatasetItem({ x: -9 }, 23),
  new e.DatasetItem({ x: -8 }, 26),
  new e.DatasetItem({ x: -7 }, 29),
  new e.DatasetItem({ x: -6 }, 32),
  new e.DatasetItem({ x: -5 }, 35),
  new e.DatasetItem({ x: -4 }, 38),
  new e.DatasetItem({ x: -3 }, 41),
  new e.DatasetItem({ x: -2 }, 44),
  new e.DatasetItem({ x: -1 }, 47),
  new e.DatasetItem({ x: 0 }, 50),
  new e.DatasetItem({ x: 1 }, 53),
  new e.DatasetItem({ x: 2 }, 56),
  new e.DatasetItem({ x: 3 }, 59),
  new e.DatasetItem({ x: 4 }, 62),
  new e.DatasetItem({ x: 5 }, 65),
  new e.DatasetItem({ x: 6 }, 68),
  new e.DatasetItem({ x: 7 }, 71),
  new e.DatasetItem({ x: 8 }, 74),
  new e.DatasetItem({ x: 9 }, 77),
  new e.DatasetItem({ x: 10 }, 80),
];

// f(x) = 3x² + 2x + 7
const dataset2 = [
  new e.DatasetItem({ x: -10 }, 287),
  new e.DatasetItem({ x: -9 }, 232),
  new e.DatasetItem({ x: -8 }, 183),
  new e.DatasetItem({ x: -7 }, 140),
  new e.DatasetItem({ x: -6 }, 103),
  new e.DatasetItem({ x: -5 }, 72),
  new e.DatasetItem({ x: -4 }, 47),
  new e.DatasetItem({ x: -3 }, 28),
  new e.DatasetItem({ x: -2 }, 15),
  new e.DatasetItem({ x: -1 }, 8),
  new e.DatasetItem({ x: 0 }, 7),
  new e.DatasetItem({ x: 1 }, 12),
  new e.DatasetItem({ x: 2 }, 23),
  new e.DatasetItem({ x: 3 }, 40),
  new e.DatasetItem({ x: 4 }, 63),
  new e.DatasetItem({ x: 5 }, 92),
  new e.DatasetItem({ x: 6 }, 127),
  new e.DatasetItem({ x: 7 }, 168),
  new e.DatasetItem({ x: 8 }, 215),
  new e.DatasetItem({ x: 9 }, 268),
  new e.DatasetItem({ x: 10 }, 327),
];

const minErrorExpected = 0.1;
const populationSize = 1_000;
const mutationChance = 0.15;
const maxGenerations = 100;

const ans1 = e.evolve(
  dataset1,
  minErrorExpected,
  populationSize,
  mutationChance,
  maxGenerations,
  Math.random,
);

console.log("dataset1", ans1.expression);

if (ans1.expression) {
  console.log(ast.toInfixNotation(ans1.expression));
}

const ans2 = e.evolve(
  dataset2,
  minErrorExpected,
  populationSize,
  mutationChance,
  maxGenerations,
  Math.random,
);

console.log("dataset2", ans2.expression);

if (ans2.expression) {
  console.log(ast.toInfixNotation(ans2.expression));
}
