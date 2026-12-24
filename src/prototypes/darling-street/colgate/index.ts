import { section, type Survey } from '../section';
import { AVENUE } from './avenue';
import { COOPER } from './cooper';
import { FACTORY } from './factory';
import { HARBOUR } from './harbour';
import { STREET } from './street';
import survey from './survey.json';

export default section('colgate', survey as Survey, [STREET, AVENUE, FACTORY, COOPER, HARBOUR]);
