"""Average the weights of two trained models, to keep what each is better at.

Both must have the same architecture and starting weights. Choose the share on
the validation set, never on test. The result replaces the checkpoint export.py reads.

    python blend.py old.pt new.pt --new-share 0.75
"""

import argparse

import torch

from train import CHECKPOINTS


def blend(old, new, share):
    """Weighted average of two state dicts; whole-number counters come from the new one."""
    assert old.keys() == new.keys()
    return {k: old[k] * (1 - share) + v * share if v.is_floating_point() else v for k, v in new.items()}


def main():
    """Read both checkpoints, blend them and save the result."""
    parser = argparse.ArgumentParser()
    parser.add_argument("models", nargs=2)
    parser.add_argument("--new-share", type=float, required=True)
    args = parser.parse_args()
    old, new = (torch.load(m, map_location="cpu") for m in args.models)
    assert old["arch"] == new["arch"]
    state = blend(old["state_dict"], new["state_dict"], args.new_share)
    torch.save({"arch": new["arch"], "state_dict": state}, CHECKPOINTS / f"{new['arch']}.pt")


if __name__ == "__main__":
    main()
