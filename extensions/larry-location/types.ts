export interface CollisionReportingCentre {
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  phone: string;
  hours: string;
  notes?: string;
}

export interface CityCoordinates {
  lat: number;
  lng: number;
}
