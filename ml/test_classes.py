import csv
from pathlib import Path

import torch

from blend import blend
from classes import CLASSES, REALWASTE, TRASHNET
from fetch_openimages import crop_box

with open(Path(__file__).parent / "openimages.csv", newline="") as f:
    EVERYDAY = list(csv.DictReader(f))


def test_every_source_folder_maps_to_a_class():
    """Every dataset folder maps to one of our classes."""
    for label in [*REALWASTE.values(), *TRASHNET.values()]:
        assert label in CLASSES


def test_every_class_has_training_data():
    """Every class gets photos from at least one dataset."""
    used = set(REALWASTE.values()) | set(TRASHNET.values()) | {r["label"] for r in EVERYDAY}
    assert used == set(CLASSES)


def test_class_names_are_unique():
    """No class name appears twice."""
    assert len(CLASSES) == len(set(CLASSES))


def test_a_photographer_is_only_in_one_split():
    """No photographer's pictures are in both training and test."""
    splits = {}
    for r in EVERYDAY:
        splits.setdefault(r["author_url"] or r["author"], set()).add(r["split"])
    assert all(len(s) == 1 for s in splits.values())


def test_crop_keeps_a_margin_and_stays_inside_the_image():
    """The crop adds 20% of the longer side around the box, cut off at the image edge."""
    assert crop_box((1000, 500), [0.4, 0.6, 0.4, 0.6]) == (360, 160, 640, 340)
    assert crop_box((1000, 500), [0.0, 1.0, 0.0, 1.0]) == (0, 0, 1000, 500)


def test_blend_averages_weights_and_keeps_counters():
    """A 75% blend sits three quarters of the way to the new weights."""
    old = {"w": torch.tensor([0.0]), "n": torch.tensor(3)}
    new = {"w": torch.tensor([4.0]), "n": torch.tensor(5)}
    mixed = blend(old, new, 0.75)
    assert mixed["w"].item() == 3.0 and mixed["n"].item() == 5
