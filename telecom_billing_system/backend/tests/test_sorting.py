import sys
import unittest
from pathlib import Path

from sqlalchemy import asc, desc

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from utils.sorting import normalize_sorting_args


class SortingHelpersTestCase(unittest.TestCase):
    def test_normalize_sorting_args_uses_defaults_for_invalid_values(self):
        sort_by, sort_order, direction = normalize_sorting_args(
            "unknown",
            "sideways",
            {"BillID": object()},
            default_field="BillID",
            default_order="desc",
        )

        self.assertEqual(sort_by, "BillID")
        self.assertEqual(sort_order, "desc")
        self.assertIs(direction, desc)

    def test_normalize_sorting_args_keeps_valid_values(self):
        sort_by, sort_order, direction = normalize_sorting_args(
            "BillID",
            "asc",
            {"BillID": object()},
            default_field="BillID",
            default_order="desc",
        )

        self.assertEqual(sort_by, "BillID")
        self.assertEqual(sort_order, "asc")
        self.assertIs(direction, asc)


if __name__ == "__main__":
    unittest.main()
