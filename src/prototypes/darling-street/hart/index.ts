import { section, type Survey } from '../section';
import { HOUSES } from './houses';
import { PARK } from './park';
import { SHORE } from './shore';
import { STREET } from './street';
import survey from './survey.json';

export default section('hart', survey as Survey, [STREET, HOUSES, SHORE, PARK]);
