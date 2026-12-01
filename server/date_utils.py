from datetime import datetime, timezone


def to_timestamp(value):
    if value is None or value == '':
        return None

    try:
        timestamp = float(value)
    except (TypeError, ValueError):
        try:
            parsed = datetime.fromisoformat(str(value).replace('Z', '+00:00'))
        except ValueError:
            return None
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed.timestamp()

    if abs(timestamp) > 100_000_000_000:
        timestamp /= 1000
    return timestamp


def record_year(value):
    timestamp = to_timestamp(value)
    if timestamp is None:
        return None
    try:
        return datetime.fromtimestamp(timestamp, timezone.utc).year
    except (OverflowError, OSError, ValueError):
        return None


def record_date(value):
    timestamp = to_timestamp(value)
    if timestamp is None:
        return None
    try:
        return datetime.fromtimestamp(timestamp, timezone.utc).date().isoformat()
    except (OverflowError, OSError, ValueError):
        return None


def format_utc_timestamp(value):
    timestamp = to_timestamp(value)
    if timestamp is None:
        return ''
    try:
        return datetime.fromtimestamp(timestamp, timezone.utc).strftime('%b %d, %Y %H:%M UTC')
    except (OverflowError, OSError, ValueError):
        return ''
