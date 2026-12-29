import test from 'node:test'
import assert from 'node:assert/strict'
import {
  plans,
  opening,
  wallet,
  windowFor,
  localForecast,
  noService,
  endDate,
} from './src/model.ts'
const [first, , , , term] = plans
function setup(plan) {
  return {
    initial: opening(plan),
    start: '2027-03-13',
    spring: true,
    logs: [
      { kind: 'regular', date: '2027-03-13', amount: 1 },
      { kind: 'extra', date: '2027-03-13', amount: 1 },
      { kind: 'dollars', date: '2027-03-13', amount: 425 },
    ],
    weekday: 2,
    weekend: 1,
    skip: false,
  }
}
test('Sunday replaces only regular weekly swipes', () => {
  const x = setup(first)
  assert.equal(wallet(x, first, x.start).regular, 18)
  assert.deepEqual(wallet(x, first, '2027-03-14'), {
    regular: 19,
    extra: 14,
    dollars: 9075,
    points: 0,
    flex: 0,
    rollover: 0,
  })
})
test('term balances do not reset on Sunday', () => {
  assert.equal(wallet(setup(term), term, '2027-03-14').regular, 234)
})
test('a correction holds through Saturday then resets', () => {
  const x = setup(first)
  x.reconciled = {
    date: '2027-03-14',
    count: 3,
    values: { ...opening(first), regular: 7 },
  }
  assert.equal(wallet(x, first, '2027-03-20').regular, 7)
  assert.equal(wallet(x, first, '2027-03-21').regular, 19)
})
test('today consumes expected demand and Saturday ends a week', () => {
  const x = setup(first)
  assert.deepEqual(windowFor(x, first, x.start).daily, [0])
})
test('spring break and weekend', () => {
  assert.deepEqual(
    windowFor({ ...setup(first), skip: true }, first, '2027-03-14').daily,
    [1, 0, 0, 0, 0, 0, 1],
  )
})
test('winter and holiday exclusions', () => {
  assert.equal(noService('2026-11-26', term), true)
  assert.equal(
    noService(
      '2027-01-06',
      plans.find((p) => p.id === 'ez19'),
    ),
    true,
  )
  assert.equal(noService('2027-01-06', term), false)
})
test('different spring end dates', () => {
  assert.equal(endDate(true, true), '2027-05-18')
  assert.equal(endDate(true, false), '2027-05-14')
})
test('browser forecast handles exact and insufficient balances', () => {
  assert.equal(localForecast({ swipes: 4, daily: [4] }).short, 0)
  assert.equal(localForecast({ swipes: 3, daily: [4] }).short, 2000)
})
import { keysFor, planOptions } from './src/model.ts'
import { places, canLog } from './src/locations.ts'
const [platinum, flex150, flex125, , , only] = planOptions(2)
test('three separate catalogs', () => {
  assert.deepEqual(
    [0, 1, 2].map((i) => planOptions(i).length),
    [3, 8, 6],
  )
  assert.equal(new Set(plans.map((p) => p.id)).size, 17)
})
test('Barnard Flex means points, never CU Flex', () => {
  assert.equal(opening(flex125).points, 40000)
  assert.equal(opening(flex150).flex, 0)
  assert.deepEqual(keysFor(flex150, true), ['regular', 'points'])
  assert.deepEqual(keysFor(only, true), ['points'])
})
test('Platinum uses the selected day and preserves points', () => {
  const x = {
    ...setup(platinum),
    reset: 1,
    logs: [
      { date: '2027-03-13', kind: 'regular', amount: 1 },
      { date: '2027-03-13', kind: 'points', amount: 525 },
    ],
  }
  assert.equal(wallet(x, platinum, '2027-03-14').regular, 18)
  assert.equal(wallet(x, platinum, '2027-03-15').regular, 19)
  assert.equal(wallet(x, platinum, '2027-03-15').points, 14475)
  assert.equal(windowFor(x, platinum, '2027-03-14').last, '2027-03-14')
})
test('Barnard has different winter dates', () => {
  assert.equal(endDate(false, false, true), '2026-12-23')
  assert.equal(noService('2027-01-16', platinum), true)
  assert.equal(noService('2027-01-18', platinum), false)
})
test('points only at four Barnard counters', () => {
  const eligible = places.filter((p) => p.accepts.includes('points'))
  assert.equal(eligible.length, 4)
  assert.ok(eligible.every((p) => p.area === 'Barnard'))
})
test('exchange and winter service', () => {
  const hewitt = places.find((p) => p.name === 'Hewitt Dining Hall')
  assert.equal(canLog(hewitt, 'swipe', '2027-01-18'), false)
  assert.equal(canLog(hewitt, 'swipe', '2027-01-19'), true)
  assert.equal(canLog(places[0], 'barnard', '2027-01-18'), false)
  assert.equal(canLog(places[0], 'swipe', '2027-01-06'), true)
  assert.equal(canLog(places[0], 'dollars', '2027-01-06'), false)
})
test('Flex only and ambiguous locations', () => {
  const byName = (n) => places.find((p) => p.name === n)
  assert.deepEqual(byName('Robert F. Smith Dining Hall').accepts, ['flex'])
  assert.deepEqual(byName('Chipotle').accepts, ['flex'])
  assert.ok(byName('Liz’s Place').check.includes('swipe'))
  assert.ok(byName('Grace Dodge Dining Hall').check.includes('barnard'))
  assert.equal(places.filter((p) => p.area === 'Flex partners').length, 23)
})
