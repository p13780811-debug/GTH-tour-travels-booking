"""Explicit table-header mapping; never infer field identity from column order."""

import re

ALIASES = {
    "title": {"project name", "name of project", "project"},
    "rera_id": {
        "maharera registration number",
        "maharera registration no",
        "registration number",
        "registration no",
        "rera id",
        "rera number",
        "rera no",
    },
    "developer": {"promoter name", "name of promoter", "developer name", "promoter", "developer"},
    "location": {"project location", "project address", "location"},
    "taluka": {"taluka", "taluka location"},
    "pin_code": {"pincode", "pin code", "postal code"},
    "snapshot_status": {"status"},
    "city": {"city"},
    "district": {"district"},
    "state": {"state"},
    "snapshot_date": {"as of"},
}

# Exact IDs of the test entries confirmed in the supplied district snapshot.
_QUARANTINED_IDS = frozenset({"PR1330002500050", "PR1330002500053", "PR2000002500044"})
_ID_PATTERN = re.compile(r"P(?:[0-9]{11}|[RMCP][0-9]{13})")


def valid_maharera_id(value):
    return isinstance(value, str) and _ID_PATTERN.fullmatch(value) is not None


_NAVIGATION_MARKERS = {
    "skip to main content",
    "sitemap",
    "feedback",
    "faq",
    "faqs",
}


def _normalize(value):
    return re.sub(r"[^a-z0-9]+", " ", value.lower()).strip()


def _looks_like_navigation(value):
    normalized = _normalize(value)
    return any(marker in normalized for marker in _NAVIGATION_MARKERS)


def parse_table(headers, rows):
    normalized = [_normalize(heading) for heading in headers]
    mapping = {}
    for field, aliases in ALIASES.items():
        matches = [index for index, heading in enumerate(normalized) if heading in aliases]
        if len(matches) > 1:
            raise ValueError("Ambiguous registry table header")
        if matches:
            mapping[field] = matches[0]
    if not {"title", "rera_id"}.issubset(mapping):
        raise ValueError("Registry table headers are unsupported; no import performed")
    result = []
    for cells in rows:
        if len(cells) != len(headers):
            raise ValueError("Registry table row does not match headers")
        record = {field: cells[index].strip() for field, index in mapping.items() if cells[index].strip()}
        if not record.get("title") or not valid_maharera_id(record.get("rera_id")):
            raise ValueError("Registry row is missing a valid project identity")
        if record["rera_id"] in _QUARANTINED_IDS:
            raise ValueError("Quarantined known test registry record: " + record["rera_id"])
        if _looks_like_navigation(record["title"]) or _looks_like_navigation(record.get("developer", "")):
            raise ValueError("Registry row looks like portal navigation rather than a project")
        result.append(record)
    return result
