import unittest
from datetime import datetime, timezone
from unittest.mock import patch

from server.call_logic import get_context_page
from server.crime_logic import build_map_index, get_map_data, get_page, normalize_crime
from server.main import app


def timestamp(value):
    return int(datetime.fromisoformat(value).replace(tzinfo=timezone.utc).timestamp() * 1000)


class CrimeMapTests(unittest.TestCase):
    def setUp(self):
        self.records = [
            {
                'CCNumber': 'A1',
                'CrimeDateTime': timestamp('2024-08-29T12:00:00'),
                'Description': 'BURGLARY',
                'Latitude': 39.29,
                'Longitude': -76.61,
                'Location': '100 MAIN ST',
                'Neighborhood': 'DOWNTOWN',
            },
            {
                'CCNumber': 'A2',
                'CrimeDateTime': timestamp('2014-08-30T12:00:00'),
                'Description': 'ROBBERY',
                'Latitude': 39.291,
                'Longitude': -76.611,
                'Location': '200 MAIN ST',
                'Neighborhood': 'DOWNTOWN',
            },
            {
                'CCNumber': 'A3',
                'CrimeDateTime': timestamp('2014-08-29T12:00:00'),
                'Description': 'BURGLARY',
                'Latitude': 0,
                'Longitude': 0,
                'Location': '',
                'Neighborhood': '',
            },
            {
                'CCNumber': 'A4',
                'CrimeDateTime': timestamp('2025-08-29T12:00:00'),
                'Description': 'BURGLARY',
                'Latitude': 39.29,
                'Longitude': -76.61,
            },
        ]

    def test_map_filters_and_excludes_invalid_coordinates(self):
        index = build_map_index(self.records)
        result = get_map_data(
            index,
            self.records,
            crime_type='BURGLARY',
            year=2024,
        )

        self.assertEqual(result['total'], 1)
        self.assertEqual(result['items'][0]['CCNumber'], 'A1')
        self.assertEqual(sum(cell['count'] for cell in result['hotspots']), 1)
        self.assertEqual(result['filters']['years'], [2024, 2014])
        self.assertEqual(
            get_page(self.records, limit=1)['items'][0]['CrimeDate'],
            '2024-08-29',
        )

    def test_map_index_aggregates_filtered_hotspots_from_all_years(self):
        index = build_map_index(self.records)
        result = get_map_data(index, self.records, crime_type='BURGLARY')

        self.assertEqual(result['total'], 1)
        self.assertEqual(result['items'][0]['CCNumber'], 'A1')

    def test_swapped_baltimore_coordinates_are_corrected_for_map_and_table(self):
        record = {
            'CCNumber': 'A5',
            'CrimeDateTime': timestamp('2024-08-29T12:00:00'),
            'Description': 'BURGLARY',
            'Latitude': -76.657,
            'Longitude': 39.281,
        }
        index = build_map_index([record])
        result = get_map_data(index, [record])
        normalized = normalize_crime(record)

        self.assertAlmostEqual(result['items'][0]['Latitude'], 39.281)
        self.assertAlmostEqual(result['items'][0]['Longitude'], -76.657)
        self.assertAlmostEqual(normalized['Latitude'], 39.281)
        self.assertAlmostEqual(normalized['Longitude'], -76.657)


class CallContextTests(unittest.TestCase):
    def test_context_is_case_insensitive_scoped_to_utc_date_and_ordered(self):
        records = [
            {
                'callDateTime': timestamp('2014-08-29T16:00:00'),
                'Neighborhood': 'Downtown',
                'description': 'Later call',
            },
            {
                'callDateTime': timestamp('2014-08-29T13:00:00'),
                'Neighborhood': 'DOWNTOWN',
                'description': 'Earlier call',
            },
            {
                'callDateTime': timestamp('2014-08-30T00:00:00'),
                'Neighborhood': 'Downtown',
                'description': 'Next day',
            },
            {
                'callDateTime': timestamp('2014-08-29T13:00:00'),
                'Neighborhood': 'Waverly',
                'description': 'Different neighborhood',
            },
        ]

        result = get_context_page(records, neighborhood='downtown', date='2014-08-29')

        self.assertEqual(result['total'], 2)
        self.assertEqual(
            [item['description'] for item in result['items']],
            ['Earlier call', 'Later call'],
        )

    def test_context_rejects_non_iso_date(self):
        with self.assertRaises(ValueError):
            get_context_page([], neighborhood='Downtown', date='20140829')


class CrimeApiTests(unittest.TestCase):
    def test_crime_endpoint_returns_filtered_page_and_upstream_total(self):
        record = {
            'CCNumber': 'A1',
            'CrimeDateTime': timestamp('2024-08-29T12:00:00'),
            'Description': 'BURGLARY',
        }
        with patch(
            'server.main.data_service.get_crime_page',
            return_value=([record], 123),
        ) as get_crime_page:
            response = app.test_client().get(
                '/api/crime?limit=1&year=2024&crimeType=BURGLARY',
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json['total'], 123)
        self.assertEqual(response.json['items'][0]['CrimeDate'], '2024-08-29')
        get_crime_page.assert_called_once_with(
            limit=1,
            year=2024,
            crime_type='BURGLARY',
        )

    def test_crime_map_endpoint_combines_index_and_filtered_sample(self):
        records = [{
            'CCNumber': 'A1',
            'CrimeDateTime': timestamp('2024-08-29T12:00:00'),
            'Description': 'BURGLARY',
            'Latitude': 39.29,
            'Longitude': -76.61,
        }]
        index = build_map_index(records)
        with (
            patch(
                'server.main.data_service.get_crime_map_index',
                return_value=index,
            ),
            patch(
                'server.main.data_service.get_crime_page',
                return_value=(records, 1),
            ) as get_crime_page,
        ):
            response = app.test_client().get(
                '/api/crime/map?year=2024&crimeType=BURGLARY',
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json['total'], 1)
        self.assertEqual(response.json['items'][0]['CCNumber'], 'A1')
        get_crime_page.assert_called_once_with(
            limit=2000,
            year=2024,
            crime_type='BURGLARY',
        )

    def test_invalid_map_year_is_rejected_before_loading_index(self):
        with patch('server.main.data_service.get_crime_map_index') as get_index:
            response = app.test_client().get('/api/crime/map?year=2025')

        self.assertEqual(response.status_code, 400)
        get_index.assert_not_called()


if __name__ == '__main__':
    unittest.main()
