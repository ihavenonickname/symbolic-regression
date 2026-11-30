import { assertLessOrEqual, assertNotEquals } from "@std/assert";
import * as evolution from "../src/evolution.ts";
import { assert } from "node:console";

// I dislike javascript so much.
function mulberry32(seed: number) {
  return function () {
    let t = seed += 0x6D2B79F5;

    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const acceptableError = 0.1;
const populationSize = 1_000;
const mutationChance = 0.15;
const maxGenerations = 100;

Deno.test("f(x) = 3x + 50", () => {
  // Arrange
  const dataset = [
    new evolution.DatasetItem({ x: -10 }, 20),
    new evolution.DatasetItem({ x: -9 }, 23),
    new evolution.DatasetItem({ x: -8 }, 26),
    new evolution.DatasetItem({ x: -7 }, 29),
    new evolution.DatasetItem({ x: -6 }, 32),
    new evolution.DatasetItem({ x: -5 }, 35),
    new evolution.DatasetItem({ x: -4 }, 38),
    new evolution.DatasetItem({ x: -3 }, 41),
    new evolution.DatasetItem({ x: -2 }, 44),
    new evolution.DatasetItem({ x: -1 }, 47),
    new evolution.DatasetItem({ x: 0 }, 50),
    new evolution.DatasetItem({ x: 1 }, 53),
    new evolution.DatasetItem({ x: 2 }, 56),
    new evolution.DatasetItem({ x: 3 }, 59),
    new evolution.DatasetItem({ x: 4 }, 62),
    new evolution.DatasetItem({ x: 5 }, 65),
    new evolution.DatasetItem({ x: 6 }, 68),
    new evolution.DatasetItem({ x: 7 }, 71),
    new evolution.DatasetItem({ x: 8 }, 74),
    new evolution.DatasetItem({ x: 9 }, 77),
    new evolution.DatasetItem({ x: 10 }, 80),
  ];

  const prng = mulberry32(42);

  const parameters: evolution.EvolutionParameters = {
    dataset,
    acceptableError,
    populationSize,
    mutationChance,
    maxGenerations,
    prng,
  };

  // Act
  const {
    individual: { program, averageError },
    generations,
    success,
  } = evolution.evolve(parameters);

  // Assert
  assert(success);
  assertLessOrEqual(generations, maxGenerations);
  assertNotEquals(program, null);
  assertNotEquals(averageError, null);
  assertLessOrEqual(averageError, acceptableError);
});
