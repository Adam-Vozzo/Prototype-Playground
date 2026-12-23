import { section, type Survey } from '../section';
import { NORTH } from './north';
import { PARISH } from './stmarys';
import { SOUTH } from './south';
import { STREET } from './street';
import survey from './survey.json';
import { VILLAGE } from './village';

export default section('church', survey as Survey, [STREET, NORTH, PARISH, SOUTH, VILLAGE]);
