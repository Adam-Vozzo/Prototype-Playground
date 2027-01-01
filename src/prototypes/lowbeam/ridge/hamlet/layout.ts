import {Batch} from './model.ts'
import {summitSites} from './summit.ts'
import {village} from './village.ts'
import {shrine} from './shrine.ts'
import {breakwater} from './breakwater.ts'

// Stationing is always in the direction of the ascent, including on the return run.
export function* streets():Generator<[string,Batch]> {
  yield* breakwater()
  yield* village()
  const b=new Batch()
  shrine(b)
  yield ['Old Shrine · Namimori',b]
  yield* summitSites()
}
