import { section, type Survey } from '../section';
import { END } from './end';
import { NORTH } from './north';
import { SOUTH } from './south';
import { FIRE } from './fire';
import { CIVIC } from './south-civic';
import { HALL } from './south-hall';
import { STREET } from './street';
import survey from './survey.json';

export default section('townhall', survey as Survey, [STREET, NORTH, END, SOUTH, CIVIC, HALL, FIRE]);
