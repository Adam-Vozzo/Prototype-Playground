import { section, type Survey } from '../section';
import { ARCADE } from './arcade';
import { HOTEL } from './hotel';
import { NORTH } from './north';
import { SOUTH } from './south';
import { SQUARE } from './square';
import { STREET } from './street';
import survey from './survey.json';

export default section('loyalty', survey as Survey, [STREET, SQUARE, HOTEL, NORTH, ARCADE, SOUTH]);
