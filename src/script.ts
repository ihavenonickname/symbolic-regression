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

// f(x) = 3x² + 2x + 7
const dataset1 = [
  new e.DatasetItem({ x: -1000 }, 2998007),
  new e.DatasetItem({ x: -950 }, 2705607),
  new e.DatasetItem({ x: -900 }, 2428207),
  new e.DatasetItem({ x: -850 }, 2165807),
  new e.DatasetItem({ x: -800 }, 1918407),
  new e.DatasetItem({ x: -750 }, 1686007),
  new e.DatasetItem({ x: -700 }, 1468607),
  new e.DatasetItem({ x: -650 }, 1266207),
  new e.DatasetItem({ x: -600 }, 1078807),
  new e.DatasetItem({ x: -550 }, 906407),
  new e.DatasetItem({ x: -500 }, 749007),
  new e.DatasetItem({ x: -450 }, 606607),
  new e.DatasetItem({ x: -400 }, 479207),
  new e.DatasetItem({ x: -350 }, 366807),
  new e.DatasetItem({ x: -300 }, 269407),
  new e.DatasetItem({ x: -250 }, 187007),
  new e.DatasetItem({ x: -200 }, 119607),
  new e.DatasetItem({ x: -150 }, 67207),
  new e.DatasetItem({ x: -100 }, 29807),
  new e.DatasetItem({ x: -50 }, 7407),
  new e.DatasetItem({ x: 0 }, 7),
  new e.DatasetItem({ x: 50 }, 7607),
  new e.DatasetItem({ x: 100 }, 30207),
  new e.DatasetItem({ x: 150 }, 67807),
  new e.DatasetItem({ x: 200 }, 120407),
  new e.DatasetItem({ x: 250 }, 188007),
  new e.DatasetItem({ x: 300 }, 270607),
  new e.DatasetItem({ x: 350 }, 368207),
  new e.DatasetItem({ x: 400 }, 480807),
  new e.DatasetItem({ x: 450 }, 608407),
  new e.DatasetItem({ x: 500 }, 751007),
  new e.DatasetItem({ x: 550 }, 908607),
  new e.DatasetItem({ x: 600 }, 1081207),
  new e.DatasetItem({ x: 650 }, 1268807),
  new e.DatasetItem({ x: 700 }, 1471407),
  new e.DatasetItem({ x: 750 }, 1689007),
  new e.DatasetItem({ x: 800 }, 1921607),
  new e.DatasetItem({ x: 850 }, 2169207),
  new e.DatasetItem({ x: 900 }, 2431807),
  new e.DatasetItem({ x: 950 }, 2709407),
];

const evoParams: e.EvolutionParameters = {
  dataset: dataset1,
  acceptableError: 0.001,
  populationSize: 1_000,
  mutationChance: 0.15,
  maxGenerations: 200,
  prng: Math.random,
};

for (let i = 0; i < 10; i += 1) {
  const ans1 = e.evolve(evoParams);

  const status = ans1.success ? "success" : "failure";
  const generations = `${ans1.generations}`.padStart(3);
  const ellapsedMs = `${ans1.ellapsedMs}`.padStart(5);
  const exprStr = ast.toInfixNotation(ans1.individual.program);
  const error = ans1.individual.averageError.toFixed(4);
  const penalty = ans1.individual.nodeCountPenalty.toFixed(4);

  console.log(
    `[${status}] [generations=${generations}] [error=${error}] [node penalty=${penalty}] [ms=${ellapsedMs}] ${exprStr}`,
  );
}
