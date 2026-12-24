import unittest
from PIL import Image
from compare import compare


class Comparison(unittest.TestCase):
    def setUp(self):
        self.control = Image.new("RGB", (480, 160), (240,) * 3)
        self.control.putpixel((224, 80), (0, 80, 240))

    def test_empty_capture_is_not_a_match(self):
        with self.assertRaises(ValueError):
            compare(self.control, Image.new("RGB", self.control.size, (240,) * 3), 240)

    def test_padding_does_not_dilute_difference(self):
        changed = self.control.copy()
        changed.putpixel((224, 80), (0, 80, 227))
        self.assertEqual(compare(self.control, changed, 240)[1], 1)

    def test_tolerance_includes_twelve(self):
        changed = self.control.copy()
        changed.putpixel((224, 80), (0, 80, 228))
        self.assertEqual(compare(self.control, changed, 240)[1], 0)

    def test_displacement_counts_both_locations(self):
        moved = Image.new("RGB", self.control.size, (240,) * 3)
        moved.putpixel((225, 80), (0, 80, 240))
        mask, ratio = compare(self.control, moved, 240)
        self.assertEqual(mask.histogram()[255], 2)
        self.assertEqual(ratio, 1)


if __name__ == "__main__":
    unittest.main()
