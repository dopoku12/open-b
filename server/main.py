from pathlib import Path

from flask import Flask, abort, jsonify, request, send_from_directory
from flask_cors import CORS

if __package__:
    from . import call_logic, crime_logic, data_service
else:
    import call_logic
    import crime_logic
    import data_service

FRONTEND_DIR = Path(__file__).resolve().parent / 'dist'
app = Flask(__name__, static_folder=None)
CORS(app)


@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_frontend(path):
    if path == 'api' or path.startswith('api/'):
        abort(404)
    if path and Path(path).suffix:
        return send_from_directory(FRONTEND_DIR, path)
    return send_from_directory(FRONTEND_DIR, 'index.html')


def _api_response(build_response, get_data):
    try:
        return jsonify(build_response(get_data()))
    except ValueError as error:
        return jsonify({'error': str(error)}), 400
    except RuntimeError as error:
        app.logger.error('Failed to build dashboard response: %s', error)
        return jsonify({
            'error': 'Failed to fetch public safety data from an upstream source.',
            'details': str(error),
        }), 502


def _parse_crime_year(value):
    if not value:
        return None
    try:
        year = int(value)
    except ValueError as error:
        raise ValueError('Year must be an integer.') from error
    if not data_service.CRIME_START_YEAR <= year <= data_service.CRIME_END_YEAR:
        raise ValueError(
            'Year must be between '
            f'{data_service.CRIME_START_YEAR} and {data_service.CRIME_END_YEAR}.'
        )
    return year


@app.get('/api')
def api_index():
    return jsonify({
        'endpoints': {
            'callSummary': '/api/calls/summary',
            'calls': '/api/calls?limit=10',
            'callContext': '/api/calls/context?neighborhood=...&date=YYYY-MM-DD',
            'crime': '/api/crime?limit=10',
            'crimeMap': '/api/crime/map',
        },
    })


@app.get('/api/calls/summary')
def call_summary():
    return _api_response(call_logic.get_summary, data_service.get_calls)


@app.get('/api/calls')
def calls():
    try:
        limit = int(request.args.get('limit', '10'))
        year_value = request.args.get('year')
        year = int(year_value) if year_value else None
    except ValueError:
        return jsonify({'error': 'Limit and year must be integers.'}), 400

    field = request.args.get('field') or None
    value = request.args.get('value') or None
    sort = request.args.get('sort', 'asc')
    return _api_response(
        lambda records: call_logic.get_page(
            records,
            year=year,
            field=field,
            value=value,
            limit=limit,
            sort=sort,
        ),
        data_service.get_calls,
    )


@app.get('/api/calls/context')
def call_context():
    try:
        limit = int(request.args.get('limit', '20'))
    except ValueError:
        return jsonify({'error': 'Limit must be an integer.'}), 400

    neighborhood = request.args.get('neighborhood', '').strip()
    date = request.args.get('date', '')
    return _api_response(
        lambda records: call_logic.get_context_page(
            records,
            neighborhood=neighborhood,
            date=date,
            limit=limit,
        ),
        data_service.get_calls,
    )


@app.get('/api/crime')
def crime():
    try:
        limit = int(request.args.get('limit', '10'))
    except ValueError:
        return jsonify({'error': 'Limit must be an integer.'}), 400
    try:
        year = _parse_crime_year(request.args.get('year'))
    except ValueError as error:
        return jsonify({'error': str(error)}), 400
    if not 1 <= limit <= crime_logic.CRIME_PAGE_LIMIT:
        return jsonify({
            'error': f'Limit must be between 1 and {crime_logic.CRIME_PAGE_LIMIT}.',
        }), 400

    crime_type = request.args.get('crimeType') or None
    return _api_response(
        lambda result: crime_logic.get_page(
            result[0],
            limit=limit,
            total=result[1],
        ),
        lambda: data_service.get_crime_page(
            limit=limit,
            year=year,
            crime_type=crime_type,
        ),
    )


@app.get('/api/crime/map')
def crime_map():
    try:
        year = _parse_crime_year(request.args.get('year'))
    except ValueError as error:
        return jsonify({'error': str(error)}), 400

    crime_type = request.args.get('crimeType') or None
    return _api_response(
        lambda result: crime_logic.get_map_data(
            result[0],
            result[1],
            crime_type=crime_type,
            year=year,
        ),
        lambda: (
            data_service.get_crime_map_index(crime_logic.build_map_index),
            data_service.get_crime_page(
                limit=data_service.CRIME_PAGE_SIZE,
                year=year,
                crime_type=crime_type,
            )[0],
        ),
    )
