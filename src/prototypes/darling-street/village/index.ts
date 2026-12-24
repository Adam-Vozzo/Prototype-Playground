import { section, type Survey } from '../section';
import { COTTAGE } from './cottage';
import { NORTH } from './north';
import { BACKS } from './north-back';
import { NORTHWEST } from './north-west';
import { SOUTH } from './south';
import { ARCADE } from './south-arcade';
import { BACK } from './south-back';
import { STREET } from './street';
import survey from './survey.json';

export default section('village', survey as Survey, [STREET, NORTH, NORTHWEST, BACKS, SOUTH, ARCADE, COTTAGE, BACK]);
