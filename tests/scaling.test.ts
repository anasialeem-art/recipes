import { describe, expect, test } from 'vitest'
import seed from '../src/data/dishes.json'
import { migrate } from '../src/lib/migrations'
import { detachIngredient, factorFor, formatAmount, formatIngredient, parseStep, stepToText } from '../src/lib/scaling'

const creme = migrate(seed).dishes.find((d) => d.id === 'creme-caramel')!
const at = (servings: number) => {
  const f = factorFor(creme, servings)
  return Object.fromEntries(creme.ingredients.map((i) => [i.id, formatIngredient(i, f)]))
}

describe('crème caramel', () => {
  test('6 to 4 servings', () => {
    expect(at(4)).toEqual({
      i1: '100 g sugar', i2: '60 ml water', i3: '30 ml water to stop the cooking', i4: '4 eggs', i5: '100 g sugar',
      i6: '350 ml whole milk', i7: '350 ml heavy cream', i8: '1 tbsp vanilla extract', i9: '1 pinch salt',
    })
  })
  test('the same amounts appear inside the steps', () => {
    expect(stepToText(creme.steps[1].text, creme.ingredients, factorFor(creme, 4)))
      .toBe('Melt 100 g sugar and 60 ml water over medium-low heat without stirring. Once dark golden, take it off the heat and carefully add 30 ml water to stop the cooking. It will spit.')
  })
  test('original servings show the recipe as written', () => {
    expect(at(6)).toMatchObject({ i1: '150 g sugar', i6: '530 ml whole milk', i8: '1½ tbsp vanilla extract' })
  })
})

test('sensible rounding', () => {
  expect(formatAmount(265, 'g', 0.5)).toBe('135 g') // not 132.5
  expect(formatAmount(1.37, null, 1.0001)).toBe('1½') // not 1.37
  expect(formatAmount(3, null, 0.5)).toBe('1½')
  expect(formatAmount(3, null, 1.5)).toBe('5')
  expect(formatAmount(7, 'g', 0.5)).toBe('3.5 g')
  expect(formatAmount(1000, 'g', 1 / 3)).toBe('330 g')
  expect(formatAmount(132.5, 'g')).toBe('132.5 g') // exactly as written
})

test('nothing scales down to zero', () => {
  for (const u of ['g', 'ml', 'tsp', 'tbsp', 'pinch', 'clove', null]) expect(formatAmount(1, u, 0.01)).not.toMatch(/^0 |^0$|^ |^$/)
})

test('spoons', () => {
  expect(formatAmount(5, 'ml')).toBe('1 tsp')
  expect(formatAmount(15, 'ml')).toBe('1 tbsp')
  expect(formatAmount(1, 'tbsp', 0.5)).toBe('1½ tsp')
  expect(formatAmount(1, 'tsp', 0.5)).toBe('½ tsp')
  expect(formatAmount(2, 'tsp', 1.5)).toBe('1 tbsp')
  expect(formatAmount(1, 'tsp', 0.75)).toBe('¾ tsp')
  expect(formatAmount(29, 'ml')).toBe('2 tbsp')
  expect(formatAmount(30, 'ml')).toBe('30 ml')
})

test('units, plurals and missing amounts', () => {
  expect(formatAmount(1, 'clove', 2)).toBe('2 cloves')
  expect(formatAmount(2, 'clove', 0.5)).toBe('1 clove')
  expect(formatAmount(1, 'pinch', 0.5)).toBe('1 pinch')
  expect(formatAmount(null, null, 2)).toBe('')
  expect(formatAmount(2, 'handful', 2)).toBe('4 handful')
})

test('step references', () => {
  expect(parseStep('{i1}, {i99}', creme.ingredients)).toEqual([{ ingredient: creme.ingredients[0] }, { text: ', ' }, { missing: 'i99' }])
  expect(detachIngredient('Melt {i1} and {i10}', creme.ingredients[0])).toBe('Melt sugar and {i10}')
})
