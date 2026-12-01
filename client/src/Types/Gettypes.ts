export type CallSummary = {
  totalCall: number;
  len: {
    name: string;
    total: number;
  }[];
  graphData: {
    year: number;
    High: number;
    Medium: number;
    Low: number;
    'Non-Emergency': number;
  }[];
};

export type CallHistoryRow = {
  callDateTime: number | string;
  Neighborhood: string;
  PoliceDistrict: string;
  description: string;
  priority: string;
  location: string;
  ZIPCode: string;
};

export type CallHistoryResponse = {
  items: CallHistoryRow[];
  total: number;
  limit: number;
  filters: {
    columns: string[];
    years: number[];
    values: string[];
  };
};

export type CrimeTableRecord = {
  CCNumber: string;
  CrimeDate: string;
  CrimeDateTime: string;
  Description: string;
  Latitude: string | number;
  Location: string;
  Longitude: string | number;
  Neighborhood: string;
  [key: string]: string | number;
};

export type CrimePageResponse = {
  items: CrimeTableRecord[];
  total: number;
  limit: number;
};

export type CrimeMapPoint = {
  CCNumber: string;
  CrimeDate: string;
  CrimeDateTime: string;
  Description: string;
  Latitude: number;
  Longitude: number;
  Location: string;
  Neighborhood: string;
};

export type CrimeHotspot = {
  Latitude: number;
  Longitude: number;
  count: number;
};

export type CrimeMapResponse = {
  items: CrimeMapPoint[];
  hotspots: CrimeHotspot[];
  total: number;
  sampleLimit: number;
  filters: {
    crimeTypes: string[];
    years: number[];
  };
};

export type CallContextResponse = {
  items: CallHistoryRow[];
  total: number;
  limit: number;
  neighborhood: string;
  date: string;
};
