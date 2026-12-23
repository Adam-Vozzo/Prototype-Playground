import { section, WEST, type Survey } from '../section';
import { CHURCH } from './church';
import { NORTH } from './north';
import { PARK } from './park';
import { SOUTH } from './south';
import { STREET } from './street';
import survey from './survey.json';

/** Darling Street from number 201 west to Gladstone Park. */
export default section('west', WEST.path, WEST.walk, WEST.paint, survey as Survey, [STREET, NORTH, SOUTH, CHURCH, PARK]);
