export interface IZone {
  id: number;
  name?: string | null;
  description?: string | null;
  geom?: string | null;
  properties?: string | null;
}

export type NewZone = Omit<IZone, 'id'> & { id: null };
