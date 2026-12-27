"""Try training settings until a set time and keep the best model on validation.

Score = mean of accuracy on the two waste datasets and average recall per class
on the everyday photos. The test set is not touched here.

    python search.py --until 11:00
"""

import argparse
import copy
import datetime as dt
import json
import random
import time

import torch
from torch import nn
from torch.utils.data import DataLoader, WeightedRandomSampler
from torchvision import transforms

from classes import CLASSES
from dataset import EVAL_TRANSFORM, IMAGE_SIZE, MEAN, STD, WasteImages
from train import CHECKPOINTS, build_model

LOG = CHECKPOINTS / "search.jsonl"
FIRST = {"arch": "mobilenet_v3_large", "lr": 3e-4, "epochs": 12, "smoothing": 0.1, "crop": 0.5,
         "mixup": 0.0, "everyday": 1.0, "decay": 1e-4, "seed": 42}
CHOICES = {"arch": ["mobilenet_v3_large"],
           "lr": [1.5e-4, 3e-4, 6e-4, 1e-3], "epochs": [8, 12, 18], "smoothing": [0.0, 0.05, 0.1],
           "crop": [0.25, 0.4, 0.6], "mixup": [0.0, 0.2, 0.4], "everyday": [1.0, 1.5, 2.5],
           "decay": [1e-4, 1e-2, 5e-2]}


def propose(rng, done):
    """The first settings, then random ones, then small changes to one of the three best."""
    if not done:
        return dict(FIRST)
    if len(done) < 5 or rng.random() < 0.25:
        cfg = {k: rng.choice(v) for k, v in CHOICES.items()}
    else:
        best = sorted(done, key=lambda r: -r["score"])[:3]
        cfg = dict(rng.choice(best)["config"])
        for key in rng.sample(list(CHOICES), 2):
            cfg[key] = rng.choice(CHOICES[key])
    cfg["seed"] = rng.randrange(10**6)
    return cfg


def score_of(correct, rows):
    """(score, waste accuracy, everyday recall averaged over classes) from one hit/miss per row."""
    waste, everyday = [], {}
    for ok, row in zip(correct, rows):
        if row["source"] == "openimages":
            everyday.setdefault(row["label"], []).append(ok)
        else:
            waste.append(ok)
    a = sum(waste) / len(waste)
    b = sum(sum(v) / len(v) for v in everyday.values()) / len(everyday)
    return (a + b) / 2, a, b


def train(cfg, deadline, device):
    """Train one model. Returns (score, waste, everyday, state_dict), or None if time ran out."""
    torch.manual_seed(cfg["seed"])
    augment = transforms.Compose([
        transforms.RandomResizedCrop(IMAGE_SIZE, scale=(cfg["crop"], 1.0)),
        transforms.RandomHorizontalFlip(), transforms.RandomVerticalFlip(0.2), transforms.RandomRotation(20),
        transforms.ColorJitter(0.3, 0.3, 0.3, 0.05), transforms.ToTensor(), transforms.Normalize(MEAN, STD),
    ])
    data, val = WasteImages("train", augment), WasteImages("val", EVAL_TRANSFORM)
    counts = {}
    for r in data.rows:
        counts[r["label"]] = counts.get(r["label"], 0) + 1
    # Rare classes are drawn more often, by the square root of how rare they are.
    weights = [(cfg["everyday"] if r["source"] == "openimages" else 1.0) / counts[r["label"]] ** 0.5
               for r in data.rows]
    loader = DataLoader(data, 32, sampler=WeightedRandomSampler(weights, len(data)), num_workers=2,
                        persistent_workers=True, drop_last=True)
    val_loader = DataLoader(val, 64, num_workers=1, persistent_workers=True)

    model, head = build_model(cfg["arch"])
    model.to(device)
    average = copy.deepcopy(model).eval()
    head_ids = {id(p) for p in head.parameters()}
    steps = cfg["epochs"] * len(loader)
    optimizer = torch.optim.AdamW([
        {"params": [p for p in model.parameters() if id(p) not in head_ids]},
        {"params": list(head.parameters())}], lr=cfg["lr"], weight_decay=cfg["decay"])
    schedule = torch.optim.lr_scheduler.OneCycleLR(
        optimizer, max_lr=[cfg["lr"], cfg["lr"] * 4], total_steps=steps, pct_start=0.15)
    loss_fn = nn.CrossEntropyLoss(label_smoothing=cfg["smoothing"])
    best = None
    for epoch in range(cfg["epochs"]):
        model.train()
        for x, y in loader:
            x, y = x.to(device), y.to(device)
            if cfg["mixup"]:
                lam = random.betavariate(cfg["mixup"], cfg["mixup"])
                other = torch.randperm(len(y), device=device)
                out = model(lam * x + (1 - lam) * x[other])
                loss = lam * loss_fn(out, y) + (1 - lam) * loss_fn(out, y[other])
            else:
                loss = loss_fn(model(x), y)
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
            schedule.step()
            with torch.no_grad():
                for a, b in zip(average.state_dict().values(), model.state_dict().values()):
                    a.lerp_(b, 0.005) if a.is_floating_point() else a.copy_(b)
            if time.time() > deadline:
                return None
        if epoch < cfg["epochs"] // 2:
            continue
        for net in (model.eval(), average):
            correct = []
            with torch.no_grad():
                for x, y in val_loader:
                    correct += (net(x.to(device)).argmax(1).cpu() == y).tolist()
            result = score_of(correct, val.rows)
            if best is None or result[0] > best[0]:
                best = (*result, {k: v.cpu().clone() for k, v in net.state_dict().items()})
    return best


def main():
    """Search until the deadline, logging every model and saving the best checkpoint."""
    parser = argparse.ArgumentParser()
    parser.add_argument("--until", required=True, help="HH:MM, local time")
    args = parser.parse_args()
    now = dt.datetime.now()
    end = dt.datetime.combine(now.date(), dt.time.fromisoformat(args.until))
    if end <= now:
        end += dt.timedelta(days=1)
    CHECKPOINTS.mkdir(exist_ok=True)
    device = "mps" if torch.backends.mps.is_available() else "cpu"
    done = [json.loads(line) for line in LOG.read_text().splitlines()] if LOG.exists() else []
    rng = random.Random(1000 + len(done))
    while time.time() < end.timestamp() - 60:
        cfg, start = propose(rng, done), time.time()
        result = train(cfg, end.timestamp(), device)
        if result is None:
            break
        score, waste, everyday, state = result
        if not done or score > max(r["score"] for r in done):
            torch.save({"arch": cfg["arch"], "state_dict": state}, CHECKPOINTS / f"{cfg['arch']}.pt")
        done.append({"score": score, "waste": waste, "everyday": everyday, "config": cfg,
                     "minutes": round((time.time() - start) / 60, 1)})
        with open(LOG, "a") as f:
            f.write(json.dumps(done[-1]) + "\n")
        print(dt.datetime.now().strftime("%H:%M"), len(done), f"{score:.4f} waste {waste:.4f} everyday {everyday:.4f}",
              cfg, flush=True)


if __name__ == "__main__":
    main()
