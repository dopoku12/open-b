from collections import defaultdict
from datetime import date as date_type

if __package__:
    from .date_utils import format_utc_timestamp, record_date, record_year, to_timestamp
else:
    from date_utils import format_utc_timestamp, record_date, record_year, to_timestamp

PRIORITIES = ('High', 'Medium', 'Low', 'Non-Emergency')
FILTER_COLUMNS = ('priority', 'Neighborhood', 'PoliceDistrict', 'ZIPCode')
CALL_FIELDS = (
    'callDateTime',
    'Neighborhood',
    'PoliceDistrict',
    'description',
    'priority',
    'location',
    'ZIPCode',
)


def normalize_call(record):
    return {
        field: '' if record.get(field) is None else record.get(field)
        for field in CALL_FIELDS
    }


def get_summary(records):
    priority_totals = {priority: 0 for priority in PRIORITIES}
    yearly_totals = defaultdict(lambda: {priority: 0 for priority in PRIORITIES})

    for raw_record in records:
        record = normalize_call(raw_record)
        priority = record.get('priority')
        year = record_year(record.get('callDateTime'))
        if priority in priority_totals:
            priority_totals[priority] += 1
            if year is not None:
                yearly_totals[year][priority] += 1

    return {
        'totalCall': len(records),
        'len': [
            {'name': priority, 'total': priority_totals[priority]}
            for priority in PRIORITIES
        ],
        'graphData': [
            {'year': year, **yearly_totals[year]}
            for year in sorted(yearly_totals)
        ],
    }


def get_page(records, *, year=None, field=None, value=None, limit=10, sort='asc'):
    if field and field not in FILTER_COLUMNS:
        raise ValueError('Unsupported call filter field.')
    if value and not field:
        raise ValueError('A filter field is required when a value is provided.')
    if not 1 <= limit <= 50:
        raise ValueError('Limit must be between 1 and 50.')
    if sort not in ('asc', 'desc'):
        raise ValueError('Sort must be either asc or desc.')

    normalized_records = [normalize_call(record) for record in records]
    filtered = normalized_records
    if year is not None:
        filtered = [
            record
            for record in filtered
            if record_year(record.get('callDateTime')) == year
        ]
    if field and value:
        filtered = [
            record for record in filtered
            if str(record.get(field, '')) == value
        ]

    def sort_timestamp(record):
        timestamp = to_timestamp(record.get('callDateTime'))
        return timestamp if timestamp is not None else float('-inf')

    filtered.sort(key=sort_timestamp, reverse=sort == 'desc')

    values = []
    if field:
        values = sorted(
            {
                str(record.get(field, ''))
                for record in normalized_records
                if record.get(field) not in (None, '')
            },
            key=str.casefold,
        )

    return {
        'items': filtered[:limit],
        'total': len(filtered),
        'limit': limit,
        'filters': {
            'columns': list(FILTER_COLUMNS),
            'years': sorted(
                {
                    year
                    for record in normalized_records
                    if (year := record_year(record.get('callDateTime'))) is not None
                },
                reverse=True,
            ),
            'values': values,
        },
    }


def get_context_page(records, *, neighborhood, date, limit=20):
    if not neighborhood.strip():
        raise ValueError('A neighborhood is required.')
    if not 1 <= limit <= 50:
        raise ValueError('Limit must be between 1 and 50.')
    try:
        parsed_date = date_type.fromisoformat(date)
    except (TypeError, ValueError):
        raise ValueError('Date must use the YYYY-MM-DD format.') from None
    if parsed_date.isoformat() != date:
        raise ValueError('Date must use the YYYY-MM-DD format.')

    normalized_neighborhood = neighborhood.strip().casefold()
    matching = []
    for raw_record in records:
        record = normalize_call(raw_record)
        if str(record.get('Neighborhood', '')).strip().casefold() != normalized_neighborhood:
            continue
        if record_date(record.get('callDateTime')) != date:
            continue
        timestamp = to_timestamp(record.get('callDateTime'))
        record['callDateTime'] = format_utc_timestamp(record.get('callDateTime'))
        matching.append((timestamp, record))
    matching.sort(key=lambda match: match[0])

    return {
        'items': [record for _, record in matching[:limit]],
        'total': len(matching),
        'limit': limit,
        'neighborhood': neighborhood,
        'date': date,
    }
