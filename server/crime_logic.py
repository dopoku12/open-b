from collections import defaultdict

if __package__:
    from .date_utils import format_utc_timestamp, record_date, record_year
else:
    from date_utils import format_utc_timestamp, record_date, record_year

CRIME_FIELDS = (
    'CrimeDateTime',
    'Age',
    'CCNumber',
    'CrimeCode',
    'Description',
    'Gender',
    'Latitude',
    'Longitude',
    'Location',
    'Neighborhood',
    'Old_District',
    'PremiseType',
    'Race',
)
HOTSPOT_CELL_SIZE = 0.003
MAP_START_YEAR = 2013
MAP_END_YEAR = 2024
CRIME_PAGE_LIMIT = 50
MAP_SAMPLE_LIMIT = 2000


def _coordinates(record):
    try:
        latitude = float(record.get('Latitude'))
        longitude = float(record.get('Longitude'))
    except (TypeError, ValueError):
        return None

    # A few Baltimore source records have their latitude and longitude reversed.
    if -77 <= latitude <= -76 and 39 <= longitude <= 40:
        latitude, longitude = longitude, latitude

    if (
        not (-90 <= latitude <= 90 and -180 <= longitude <= 180)
        or (latitude == 0 and longitude == 0)
    ):
        return None
    return latitude, longitude


def normalize_crime(record):
    normalized = {}
    coordinates = _coordinates(record)
    for field in CRIME_FIELDS:
        value = record.get(field)
        if field == 'CrimeDateTime':
            value = format_utc_timestamp(value)
        elif field == 'Latitude' and coordinates is not None:
            value = coordinates[0]
        elif field == 'Longitude' and coordinates is not None:
            value = coordinates[1]
        normalized[field] = '' if value is None else value
    normalized['CrimeDate'] = record_date(record.get('CrimeDateTime')) or ''
    return normalized


def get_page(records, *, limit=10, total=None):
    if not 1 <= limit <= CRIME_PAGE_LIMIT:
        raise ValueError(f'Limit must be between 1 and {CRIME_PAGE_LIMIT}.')
    return {
        'items': [normalize_crime(record) for record in records[:limit]],
        'total': len(records) if total is None else total,
        'limit': limit,
    }


def build_map_index(records):
    cells = defaultdict(lambda: [0.0, 0.0, 0])
    crime_types = set()
    years = set()
    for record in records:
        coordinates = _coordinates(record)
        year_value = record_year(record.get('CrimeDateTime'))
        if (
            coordinates is None
            or year_value is None
            or not MAP_START_YEAR <= year_value <= MAP_END_YEAR
        ):
            continue

        latitude, longitude = coordinates
        description = str(record.get('Description') or '')
        if description:
            crime_types.add(description)
        years.add(year_value)

        cell = (
            year_value,
            description,
            int(latitude // HOTSPOT_CELL_SIZE),
            int(longitude // HOTSPOT_CELL_SIZE),
        )
        counts = cells[cell]
        counts[0] += latitude
        counts[1] += longitude
        counts[2] += 1

    return {
        'cells': dict(cells),
        'crimeTypes': sorted(crime_types, key=str.casefold),
        'years': sorted(years, reverse=True),
    }


def get_map_data(index, sample_records, *, crime_type=None, year=None):
    cells = defaultdict(lambda: [0.0, 0.0, 0])
    total = 0
    for (
        record_year_value,
        description,
        latitude_cell,
        longitude_cell,
    ), counts in index['cells'].items():
        if (year is not None and record_year_value != year) or (
            crime_type is not None and description != crime_type
        ):
            continue

        cell = (latitude_cell, longitude_cell)
        cells[cell][0] += counts[0]
        cells[cell][1] += counts[1]
        cells[cell][2] += counts[2]
        total += counts[2]

    hotspots = [
        {
            'Latitude': counts[0] / counts[2],
            'Longitude': counts[1] / counts[2],
            'count': counts[2],
        }
        for counts in cells.values()
    ]
    hotspots.sort(key=lambda hotspot: hotspot['count'], reverse=True)

    points = []
    for record in sample_records:
        coordinates = _coordinates(record)
        if coordinates is None:
            continue
        record_year_value = record_year(record.get('CrimeDateTime'))
        description = str(record.get('Description') or '')
        if (year is not None and record_year_value != year) or (
            crime_type is not None and description != crime_type
        ):
            continue
        latitude, longitude = coordinates
        points.append({
            'CCNumber': str(record.get('CCNumber') or ''),
            'CrimeDate': record_date(record.get('CrimeDateTime')) or '',
            'CrimeDateTime': format_utc_timestamp(record.get('CrimeDateTime')),
            'Latitude': latitude,
            'Longitude': longitude,
            'Description': description,
            'Location': record.get('Location') or '',
            'Neighborhood': record.get('Neighborhood') or '',
        })
        if len(points) == MAP_SAMPLE_LIMIT:
            break

    return {
        'items': points,
        'hotspots': hotspots,
        'total': total,
        'sampleLimit': MAP_SAMPLE_LIMIT,
        'filters': {
            'crimeTypes': index['crimeTypes'],
            'years': index['years'],
        },
    }
