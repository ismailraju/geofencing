import { IZone, NewZone } from './zone.model';

export const sampleWithRequiredData: IZone = {
  id: 32565,
  geom: 'ah drat',
};

export const sampleWithPartialData: IZone = {
  id: 12552,
  geom: 'from phooey or',
};

export const sampleWithFullData: IZone = {
  id: 20774,
  name: 'after gleefully decryption',
  description: 'for',
  geom: 'safely fat inside',
  properties: 'yowza',
};

export const sampleWithNewData: NewZone = {
  geom: 'gadzooks woot blissfully',
  id: null,
};

Object.freeze(sampleWithNewData);
Object.freeze(sampleWithRequiredData);
Object.freeze(sampleWithPartialData);
Object.freeze(sampleWithFullData);
