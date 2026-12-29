import { describe, expect, test } from 'vitest'
import seed from '../src/data/dishes.json'
import { availableFilters, matches, surprise } from '../src/lib/filters'
import { findCircular, linkedIngredients, linkedServings, uses, wouldBeCircular } from '../src/lib/links'
import { migrate } from '../src/lib/migrations'
import { normalize, searchDishes } from '../src/lib/search'
import type { Dish } from '../src/lib/types'

const { dishes } = migrate(seed)
const map = new Map(dishes.map((d) => [d.id, d]))
const ids = (q: string) => searchDishes(dishes, q).map((d) => d.id)

describe('circular links', () => {
  const g = new Map(Object.entries({ a: ['b'], b: ['c'], c: [], d: ['b', 'c'] }).map(([id, l]) => [id, { id, components: l.map((dishId) => ({ dishId })) }]))
  test('blocks self, direct and indirect loops', () => {
    expect(wouldBeCircular(g, 'a', 'a')).toBe(true)
    expect(wouldBeCircular(g, 'b', 'a')).toBe(true)
    expect(wouldBeCircular(g, 'c', 'a')).toBe(true)
  })
  test('allows shared parts and new dishes', () => {
    expect(wouldBeCircular(g, 'd', 'a')).toBe(false)
    expect(wouldBeCircular(g, 'a', 'c')).toBe(false)
    expect(wouldBeCircular(g, 'new', 'a')).toBe(false)
  })
  test('finds loops in imported data without hanging', () => {
    expect(findCircular(g)).toBeNull()
    expect(findCircular(map)).toBeNull()
    const loop = new Map([...g, ['c', { id: 'c', components: [{ dishId: 'a' }] }]])
    expect(findCircular(loop)).toBe('a')
    expect(uses(loop, 'd', 'nope')).toBe(false)
  })
})

describe('linked servings and sections', () => {
  test('without servings the parent decides, and it scales', () => {
    expect(linkedServings({ dishId: 'x' }, { baseServings: 4 }, 4)).toBe(4)
    expect(linkedServings({ dishId: 'x' }, { baseServings: 4 }, 8)).toBe(8)
    expect(linkedServings({ dishId: 'x', servings: 2 }, { baseServings: 4 }, 8)).toBe(4)
  })
  test('sections limit what is listed', () => {
    const creme = map.get('creme-caramel')!
    expect(linkedIngredients({ dishId: 'creme-caramel', sections: ['Caramel'] }, creme)).toHaveLength(3)
    expect(linkedIngredients({ dishId: 'creme-caramel' }, creme)).toHaveLength(9)
  })
})

describe('Arabic search', () => {
  test('ignores hamza, ta marbuta, alef maqsura and diacritics', () => {
    expect(normalize('أُرْز')).toBe(normalize('ارز'))
    expect(normalize('إآٱأ')).toBe('اااا')
    expect(normalize('كفتة')).toBe(normalize('كفته'))
    expect(normalize('مصطفى')).toBe(normalize('مصطفي'))
    expect(normalize('مؤمن شئ')).toBe(normalize('مومن شي'))
    expect(normalize('كـــشري')).toBe('كشري')
  })
  test('finds dishes with either spelling', () => {
    expect(ids('كبسه')).toEqual(['kabsa'])
    expect(ids('كَبْسَة')).toEqual(['kabsa'])
    expect(ids('بطاطا حره')).toEqual(['batata-harra'])
    expect(ids('فته')).toEqual(expect.arrayContaining(['fatta', 'lebanese-chicken-fatteh']))
  })
  test('matches the Latin id and Latin accents', () => {
    expect(ids('koshari')).toEqual(['koshari'])
    expect(ids('Creme cara')).toEqual(['creme-caramel'])
    expect(ids('dawood basha')).toEqual(['dawood-basha'])
    expect(ids('   ')).toEqual([])
    expect(ids('xyz')).toEqual([])
  })
  test('best match first', () => expect(ids('rice')[0]).toBe('rice-vermicelli'))
  test('every dish is found by its own name and id', () => {
    for (const d of dishes) {
      expect(ids(d.name)).toContain(d.id)
      expect(ids(d.id)).toContain(d.id)
    }
  })
})

describe('filters', () => {
  const inTitle = (t: string) => dishes.filter((d) => d.titleId === t)
  test('hides filters that cannot change the list', () => {
    const rice = availableFilters(inTitle('rice')).map((f) => f.facet)
    expect(rice).not.toContain('proteins')
    expect(rice).not.toContain('status')
    expect(availableFilters(inTitle('chicken')).map((f) => f.facet)).not.toContain('proteins')
  })
  test('active values stay visible', () => {
    expect(availableFilters(inTitle('chicken'), { proteins: ['beef'] }).find((f) => f.facet === 'proteins')?.values).toEqual(['beef'])
  })
  test('widens within one filter, narrows across filters', () => {
    const n = (f: object) => dishes.filter((d) => matches(d, f)).length
    expect(n({ time: ['quick', 'long'] })).toBe(59 + 45)
    expect(n({ cuisine: ['egyptian'], time: ['quick'] })).toBeLessThan(n({ cuisine: ['egyptian'] }))
    expect(n({})).toBe(163)
  })
})

describe('surprise me', () => {
  const two = [{ id: 'a', status: 'cooked' }, { id: 'b', status: 'want-to-try' }] as Dish[]
  test('favors dishes that were not cooked', () => {
    let b = 0
    for (let i = 0; i < 1000; i++) if (surprise(two, undefined, () => i / 1000)!.id === 'b') b++
    expect(b).toBe(800)
  })
  test('does not repeat the last pick, and copes with short lists', () => {
    expect(surprise(two, 'b')!.id).toBe('a')
    expect(surprise([two[0]], 'a')!.id).toBe('a')
    expect(surprise([])).toBeNull()
  })
})
