import { section, type Survey } from '../section';
import { CLUB } from './club';
import { CORNER } from './corner';
import { HARTSIDE } from './hartside';
import { ROWS_NORTH } from './rows';
import { SOUTH } from './south';
import { STREET } from './street';
import survey from './survey.json';
import { WEST } from './west';

export default section('ewenton', survey as Survey, [STREET, WEST, CORNER, HARTSIDE, CLUB, ROWS_NORTH, SOUTH]);
