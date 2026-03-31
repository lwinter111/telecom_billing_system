from collections.abc import Mapping

from sqlalchemy import asc, desc


VALID_SORT_ORDERS = {"asc", "desc"}


def normalize_sorting_args(
    sort_by: str | None,
    sort_order: str | None,
    allowed_fields: Mapping[str, object],
    default_field: str,
    default_order: str = "asc",
):
    selected_sort_by = sort_by if sort_by in allowed_fields else default_field
    selected_sort_order = (sort_order or default_order).lower()

    if selected_sort_order not in VALID_SORT_ORDERS:
        selected_sort_order = default_order

    direction = desc if selected_sort_order == "desc" else asc
    return selected_sort_by, selected_sort_order, direction
