import { section, type Survey } from '../section';
import { HARBOUR } from './harbour';
import { NORTH } from './north';
import { SOUTH } from './south';
import { STREET } from './street';
import survey from './survey.json';

export default section('wharf', survey as Survey, [STREET, NORTH, SOUTH, HARBOUR]);
