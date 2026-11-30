import * as ast from "./ast.ts";

type Individual = {
  expression: ast.Node;
  error: number;
};

export class DatasetItem {
  #environment;
  #target;

  constructor(environment: ast.Environment, target: number) {
    this.#environment = environment;
    this.#target = target;
  }

  get environment() {
    return this.#environment;
  }

  get target() {
    return this.#target;
  }
}

class Context {
  #prng;
  #varNames;

  constructor(prng: () => number, environment: ast.Environment) {
    this.#prng = prng;
    this.#varNames = Object.keys(environment);
  }

  get varNames() {
    return this.#varNames;
  }

  randomChance(chance: number) {
    return this.#prng() < chance;
  }

  randomIntRange(a: number, b: number) {
    return a + Math.floor(this.#prng() * (b - a));
  }

  randomPick<T>(arr: T[]): T {
    return arr[this.randomIntRange(0, arr.length)];
  }
}

export function evolve(
  dataset: DatasetItem[],
  minErrorExpected: number,
  populationSize: number,
  mutationChance: number,
  maxGenerations: number,
  prng: () => number,
) {
  const ctx = new Context(prng, dataset[0].environment);
  let population: Individual[] = [];
  let generations = 0;

  for (let i = 0; i < populationSize; i += 1) {
    population.push({
      expression: createRandomExpression(ctx),
      error: 0,
    });
  }

  while (generations < maxGenerations) {
    generations += 1;

    for (const individual of population) {
      let sumError = 0;

      for (const { environment, target } of dataset) {
        const pred = ast.evaluate(individual.expression, environment);

        if (!Number.isFinite(pred)) {
          sumError = Infinity;

          break;
        }

        sumError += Math.abs(pred - target);
      }

      individual.error = sumError / dataset.length;

      if (individual.error < minErrorExpected) {
        return { ...individual, generations };
      }
    }

    population.sort((a, b) => a.error - b.error);

    const nextPopulation = [];

    for (let i = 0; i < population.length * 0.01; i += 1) {
      nextPopulation.push(population[i]);
    }

    while (nextPopulation.length < population.length) {
      const [parent1, parent2] = selectParents(population, ctx);

      const parentExpr1 = parent1.expression;
      const parentExpr2 = parent2.expression;

      const node1 = selectRandomNode(parentExpr1, ctx);
      const node2 = selectRandomNode(parentExpr2, ctx);

      const child = {
        expression: ast.replaceSubtree(parentExpr1, node1, node2),
        error: 0,
      };

      if (ctx.randomChance(mutationChance)) {
        child.expression = ast.replaceSubtree(
          child.expression,
          selectRandomNode(child.expression, ctx),
          createRandomNode(ctx),
        );
      }

      child.expression = ast.simplify(child.expression);

      // TODO improve constants with memetic approach lmao

      if (ast.count(child.expression) < 30) {
        nextPopulation.push(child);
      }
    }

    population = nextPopulation;
  }

  return { expression: null, error: null, generations };
}

function createRandomExpression(ctx: Context) {
  const nodes: ast.Node[] = [];

  for (const name of ctx.varNames) {
    nodes.push(new ast.VarNode(name));
    nodes.push(createRandomConstant(ctx));
  }

  while (nodes.length > 1) {
    let count = nodes.length;

    while (count >= 2) {
      count -= 2;

      const ctor = ctx.randomPick([
        ast.AddNode,
        ast.SubNode,
        ast.MulNode,
        ast.DivNode,
      ]);

      const leftChild = nodes.shift();
      const rightChild = nodes.shift();

      if (!leftChild || !rightChild) {
        throw new Error("Expected at least two elements");
      }

      nodes.push(new ctor(leftChild, rightChild));
    }
  }

  const lastNode = nodes.pop();

  if (!lastNode) {
    throw new Error("Expected one element");
  }

  return ast.simplify(lastNode);
}

function selectParents(
  population: Individual[],
  ctx: Context,
): [Individual, Individual] {
  let parent1 = null;

  while (true) {
    for (const individual of population) {
      if (ctx.randomChance(0.1)) {
        if (parent1 === null) {
          parent1 = individual;
          break;
        }

        if (parent1 !== individual) {
          return [parent1, individual];
        }
      }
    }
  }
}

function selectRandomNode(expression: ast.Node, ctx: Context) {
  return ctx.randomPick(ast.toArray(expression));
}

function createRandomNode(ctx: Context) {
  if (ctx.randomChance(0.5)) {
    return createRandomTerminal(ctx);
  }

  const ctor = ctx.randomPick([
    ast.AddNode,
    ast.SubNode,
    ast.MulNode,
    ast.DivNode,
  ]);

  return new ctor(createRandomTerminal(ctx), createRandomTerminal(ctx));
}

function createRandomTerminal(ctx: Context) {
  return (
    ctx.randomChance(0.5)
      ? createRandomConstant(ctx)
      : new ast.VarNode(ctx.randomPick(ctx.varNames))
  );
}

function createRandomConstant(ctx: Context) {
  return new ast.ConstNode(ctx.randomIntRange(-100, 101));
}
