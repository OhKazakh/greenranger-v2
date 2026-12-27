"""Compare two exported models on the same photos of one split.

    python compare.py old.onnx new.onnx --split val

A model with fewer classes (the first ones of CLASSES) is only judged on the
classes both know.
"""

import argparse
from collections import defaultdict

import numpy as np
import onnxruntime as ort

from classes import CLASSES
from dataset import read_split
from export import load_images


def answers(path, rows):
    """Whether each photo's top answer is right, and how many classes the model has."""
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    session = ort.InferenceSession(str(path), options, providers=["CPUExecutionProvider"])
    probs = np.concatenate([session.run(None, {"image": x})[0] for x, _ in load_images(rows)])
    truth = np.array([CLASSES.index(r["label"]) for r in rows])
    return probs.argmax(1) == truth, probs.shape[1]


def main():
    """Print accuracy per source and per class for both models, and where only one was right."""
    parser = argparse.ArgumentParser()
    parser.add_argument("models", nargs=2)
    parser.add_argument("--split", default="val")
    args = parser.parse_args()
    rows = read_split(args.split)
    results = [answers(m, rows) for m in args.models]
    shared = set(CLASSES[:min(n for _, n in results)])
    groups = defaultdict(list)
    for i, r in enumerate(rows):
        everyday = r["source"] == "openimages"
        if r["label"] in shared:
            groups["everyday, shared classes" if everyday else "waste datasets"].append(i)
        if everyday:
            groups[f"  everyday {r['label']}"].append(i)
    for name, idx in sorted(groups.items(), reverse=True):
        old, new = (ok[idx] for ok, _ in results)
        print(f"{name:28s} n={len(idx):5d} old {old.mean():.1%} new {new.mean():.1%}"
              f"  only old right {(old & ~new).sum()}, only new right {(new & ~old).sum()}")


if __name__ == "__main__":
    main()
