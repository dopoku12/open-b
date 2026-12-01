from concurrent.futures import FIRST_COMPLETED, ThreadPoolExecutor, wait
import threading
import time

import requests

CACHE_TTL_SECONDS = 300
CRIME_INDEX_TTL_SECONDS = 3600
CRIME_PAGE_SIZE = 2000
CRIME_START_YEAR = 2013
CRIME_END_YEAR = 2024

CALL_SOURCE_URLS = [
    'https://services1.arcgis.com/UWYHeuuJISiGmgXx/arcgis/rest/services/police_CallsForService_PreviousYear/FeatureServer/0/query?outFields=*&where=1%3D1&f=geojson',
    *[
        f'https://services1.arcgis.com/UWYHeuuJISiGmgXx/ArcGIS/rest/services/911_2013_2022/FeatureServer/{layer}/query?outFields=*&where=1%3D1&f=geojson'
        for layer in range(9)
    ],
]
CRIME_QUERY_URL = (
    'https://services1.arcgis.com/UWYHeuuJISiGmgXx/arcgis/rest/services/'
    'Part1_Crime_Beta/FeatureServer/0/query'
)
CRIME_INDEX_FIELDS = 'RowID,CrimeDateTime,Description,Latitude,Longitude'
CRIME_RECORD_FIELDS = (
    'RowID,CrimeDateTime,Age,CCNumber,CrimeCode,Description,Gender,Latitude,'
    'Longitude,Location,Neighborhood,Old_District,PremiseType,Race'
)

_cache_lock = threading.Lock()
_cache = {}
_cache_locks = {}


def _fetch_features(url):
    try:
        response = requests.get(url=url, timeout=(5, 25))
        response.raise_for_status()
    except requests.RequestException as error:
        raise RuntimeError(f'Upstream request failed: {error}') from error

    try:
        payload = response.json()
    except requests.exceptions.JSONDecodeError as error:
        raise RuntimeError('Upstream returned invalid JSON.') from error

    if not isinstance(payload, dict) or not isinstance(payload.get('features'), list):
        details = payload.get('error', payload) if isinstance(payload, dict) else payload
        raise RuntimeError(f'Upstream response did not contain features: {details}')

    records = []
    for feature in payload['features']:
        if not isinstance(feature, dict) or not isinstance(feature.get('properties'), dict):
            raise RuntimeError('Upstream returned invalid feature properties.')
        records.append(feature['properties'])
    return records


def _get_cached_dataset(name, loader, *, ttl_seconds=CACHE_TTL_SECONDS):
    with _cache_lock:
        cached = _cache.get(name)
        if cached is not None and time.monotonic() - cached[0] < ttl_seconds:
            return cached[1]
        lock = _cache_locks.setdefault(name, threading.Lock())

    with lock:
        with _cache_lock:
            cached = _cache.get(name)
            if cached is not None and time.monotonic() - cached[0] < ttl_seconds:
                return cached[1]

        dataset = loader()
        with _cache_lock:
            _cache[name] = (time.monotonic(), dataset)
        return dataset


def get_calls():
    def load_calls():
        records = []
        for url in CALL_SOURCE_URLS:
            records.extend(_fetch_features(url))
        return records

    return _get_cached_dataset('calls', load_calls)


def _fetch_arcgis_payload(params):
    try:
        response = requests.get(CRIME_QUERY_URL, params=params, timeout=(5, 25))
        response.raise_for_status()
    except requests.RequestException as error:
        raise RuntimeError(f'Crime source request failed: {error}') from error

    try:
        payload = response.json()
    except requests.exceptions.JSONDecodeError as error:
        raise RuntimeError('Crime source returned invalid JSON.') from error

    if not isinstance(payload, dict) or 'error' in payload:
        details = payload.get('error', payload) if isinstance(payload, dict) else payload
        raise RuntimeError(f'Crime source returned an invalid response: {details}')
    return payload


def _crime_where(*, year=None, crime_type=None):
    clauses = [
        f"CrimeDateTime >= DATE '{CRIME_START_YEAR}-01-01'",
        f"CrimeDateTime < DATE '{CRIME_END_YEAR + 1}-01-01'",
    ]
    if year is not None:
        if not CRIME_START_YEAR <= year <= CRIME_END_YEAR:
            raise ValueError(
                f'Year must be between {CRIME_START_YEAR} and {CRIME_END_YEAR}.'
            )
        clauses.extend([
            f"CrimeDateTime >= DATE '{year}-01-01'",
            f"CrimeDateTime < DATE '{year + 1}-01-01'",
        ])
    if crime_type:
        escaped_type = crime_type.replace("'", "''")
        clauses.append(f"Description = '{escaped_type}'")
    return ' AND '.join(clauses)


def _feature_attributes(payload):
    features = payload.get('features')
    if not isinstance(features, list):
        raise RuntimeError('Crime source response did not contain features.')

    records = []
    for feature in features:
        if not isinstance(feature, dict) or not isinstance(feature.get('attributes'), dict):
            raise RuntimeError('Crime source returned invalid feature attributes.')
        records.append(feature['attributes'])
    return records


def _crime_count(where):
    payload = _fetch_arcgis_payload({
        'where': where,
        'returnCountOnly': 'true',
        'f': 'json',
    })
    count = payload.get('count')
    if not isinstance(count, int):
        raise RuntimeError('Crime source response did not contain a valid record count.')
    return count


def _fetch_crime_page(where, *, offset, fields, limit=CRIME_PAGE_SIZE, order_by='RowID ASC'):
    payload = _fetch_arcgis_payload({
        'where': where,
        'outFields': fields,
        'orderByFields': order_by,
        'resultOffset': offset,
        'resultRecordCount': limit,
        'returnGeometry': 'false',
        'f': 'json',
    })
    return _feature_attributes(payload)


def iter_crime_records(*, fields=CRIME_INDEX_FIELDS):
    where = _crime_where()
    count = _crime_count(where)
    offsets = iter(range(0, count, CRIME_PAGE_SIZE))

    with ThreadPoolExecutor(max_workers=6) as executor:
        pending = set()
        for _ in range(6):
            offset = next(offsets, None)
            if offset is None:
                break
            pending.add(executor.submit(
                _fetch_crime_page,
                where,
                offset=offset,
                fields=fields,
            ))

        while pending:
            completed, pending = wait(pending, return_when=FIRST_COMPLETED)
            for future in completed:
                yield from future.result()
                offset = next(offsets, None)
                if offset is not None:
                    pending.add(executor.submit(
                        _fetch_crime_page,
                        where,
                        offset=offset,
                        fields=fields,
                    ))


def get_crime_map_index(build_index):
    return _get_cached_dataset(
        'crime-map-index',
        lambda: build_index(iter_crime_records()),
        ttl_seconds=CRIME_INDEX_TTL_SECONDS,
    )


def get_crime_page(*, limit=10, year=None, crime_type=None):
    if not 1 <= limit <= CRIME_PAGE_SIZE:
        raise ValueError(f'Limit must be between 1 and {CRIME_PAGE_SIZE}.')
    where = _crime_where(year=year, crime_type=crime_type)
    cache_key = ('crime-count', year, crime_type)
    total = _get_cached_dataset(cache_key, lambda: _crime_count(where))
    records = _fetch_crime_page(
        where,
        offset=0,
        fields=CRIME_RECORD_FIELDS,
        limit=limit,
        order_by='CrimeDateTime DESC,RowID DESC',
    )
    return records, total
