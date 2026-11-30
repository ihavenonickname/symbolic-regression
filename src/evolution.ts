import * as ast from "./ast.ts";

const MAX_NODE_CAP = 30;

type Individual = {
  program: ast.Node;
  averageError: number;
  nodeCountPenalty: number;
  fitness: number;
};

export type EvolutionParameters = {
  dataset: DatasetItem[];
  acceptableError: number;
  populationSize: number;
  mutationChance: number;
  maxGenerations: number;
  prng: () => number;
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

class EvolutionContext {
  #dataset;
  #acceptableError;
  #prng;

  constructor(parameters: EvolutionParameters) {
    this.#dataset = parameters.dataset;
    this.#acceptableError = parameters.acceptableError;
    this.#prng = parameters.prng;
  }

  get varNames() {
    return Object.keys(this.#dataset[0].environment);
  }

  get acceptableError() {
    return this.#acceptableError;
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

  createIndividual(program: ast.Node): Individual {
    const averageError = this.calculateAverageError(program);

    const nodeCountPenalty = this.#acceptableError *
      ast.count(program) /
      MAX_NODE_CAP;

    const fitness = 1 / (averageError + nodeCountPenalty);

    return { program, averageError, nodeCountPenalty, fitness };
  }

  calculateAverageError(program: ast.Node) {
    const sumError = this.#dataset
      .map((x) => ast.evaluate(program, x.environment) - x.target)
      .map((x) => Number.isFinite(x) ? x : Infinity)
      .map(Math.abs)
      .reduce((x, acc) => x + acc, 0);

    return sumError / this.#dataset.length;
  }
}

export function evolve(parameters: EvolutionParameters) {
  const ctx = new EvolutionContext(parameters);
  const {
    populationSize,
    acceptableError,
    mutationChance,
    maxGenerations,
  } = parameters;

  const startMs = performance.now();

  let population: Individual[] = [];
  let generations = 0;

  for (let i = 0; i < populationSize; i += 1) {
    const program = createRandomProgram(ctx);

    population.push(ctx.createIndividual(program));
  }

  let success = false;

  while (generations < maxGenerations) {
    generations += 1;

    population.sort((a, b) => b.fitness - a.fitness);

    if (population[0].averageError <= acceptableError) {
      success = true;

      break;
    }

    const nextPopulation = [];

    for (let i = 0; i < Math.max(5, population.length * 0.01); i += 1) {
      nextPopulation.push(population[i]);
    }

    while (nextPopulation.length < population.length) {
      let offspringProgram = crossover(population, ctx);

      offspringProgram = mutate(offspringProgram, ctx, mutationChance);

      if (ast.count(offspringProgram) > MAX_NODE_CAP) {
        continue;
      }

      offspringProgram = finetuneConstants(offspringProgram, ctx);

      const offspring = ctx.createIndividual(offspringProgram);

      nextPopulation.push(offspring);
    }

    population = nextPopulation;
  }

  const ellapsedMs = Math.round(performance.now() - startMs);

  return { individual: population[0], generations, success, ellapsedMs };
}

function createRandomProgram(ctx: EvolutionContext) {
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

function crossover(population: Individual[], ctx: EvolutionContext) {
  let parent1: Individual | null = null;
  let parent2: Individual | null = null;

  do {
    for (const individual of population) {
      if (ctx.randomChance(0.1)) {
        if (parent1 === null) {
          parent1 = individual;
        } else if (parent1 !== individual) {
          parent2 = individual;
        }

        break;
      }
    }
  } while (parent1 === null || parent2 === null);

  const node1 = selectRandomNode(parent1.program, ctx);
  const node2 = selectRandomNode(parent2.program, ctx);

  const offspringProgram = ast.replaceSubtree(parent1.program, node1, node2);

  return ast.simplify(offspringProgram);
}

function mutate(
  program: ast.Node,
  ctx: EvolutionContext,
  mutationChance: number,
) {
  if (!ctx.randomChance(mutationChance)) {
    return program;
  }

  const oldNode = selectRandomNode(program, ctx);
  const newNode = createRandomNode(ctx);
  const mutatedProgram = ast.replaceSubtree(program, oldNode, newNode);

  return ast.simplify(mutatedProgram);
}

function selectRandomNode(program: ast.Node, ctx: EvolutionContext) {
  return ctx.randomPick(ast.toArray(program));
}

function createRandomNode(ctx: EvolutionContext) {
  if (ctx.randomChance(0.5)) {
    return createRandomTerminal(ctx);
  }

  const ctor = ctx.randomPick([
    ast.AddNode,
    ast.SubNode,
    ast.MulNode,
    ast.DivNode,
    ast.PowNode,
  ]);

  return new ctor(createRandomTerminal(ctx), createRandomTerminal(ctx));
}

function createRandomTerminal(ctx: EvolutionContext) {
  return (
    ctx.randomChance(0.5)
      ? createRandomConstant(ctx)
      : new ast.VarNode(ctx.randomPick(ctx.varNames))
  );
}

function createRandomConstant(ctx: EvolutionContext) {
  const value = ctx.randomIntRange(1, 100);

  return new ast.ConstNode(value);
}

function finetuneConstants(program: ast.Node, ctx: EvolutionContext) {
  const originalError = ctx.calculateAverageError(program);
  const clone = ast.clone(program);

  const constNodes = ast.toArray(clone).filter((x) =>
    x instanceof ast.ConstNode
  );

  if (constNodes.length === 0) {
    return program;
  }

  let remainingTries = constNodes.length * 10;
  let currentError = ctx.calculateAverageError(clone);

  while (remainingTries) {
    remainingTries -= 1;

    let improved = false;

    for (const constNode of constNodes) {
      constNode.value += 1;

      let newError = ctx.calculateAverageError(clone);

      if (newError < currentError) {
        improved = true;

        currentError = newError;
      } else {
        constNode.value -= 2;

        newError = ctx.calculateAverageError(clone);

        if (newError < currentError) {
          improved = true;

          currentError = newError;
        } else {
          constNode.value += 1;
        }
      }
    }

    if (!improved) {
      break;
    }
  }

  return currentError < originalError ? ast.simplify(clone) : program;
}
