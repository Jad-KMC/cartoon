#!/usr/bin/env python3
"""Compare two cold 300-frame captures and measure the seated silhouette."""

from __future__ import annotations

import argparse
import hashlib
from pathlib import Path

from PIL import Image

FRAME_COUNT = 300
CHECK_FIRST = 27
CHECK_LAST = 266
CROP = (245, 610, 520, 655)
LUMINANCE_THRESHOLD = 100
EXPECTED_SIZE = (720, 720)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Compare all 300 frames (f000.png..f299.png) of two cold capture "
            "directories by SHA256, then assert the contact silhouette stays "
            "within 1 px for frames 27..266."
        )
    )
    parser.add_argument("first", type=Path, help="first cold capture directory")
    parser.add_argument("second", type=Path, help="second cold capture directory")
    return parser.parse_args()


def require(condition: bool, message: str) -> None:
    # Explicit check instead of ``assert`` so validation still runs under python -O.
    if not condition:
        raise AssertionError(message)


def frame_name(index: int) -> str:
    return f"f{index:03d}.png"


def require_captures(directory: Path, label: str) -> None:
    require(directory.is_dir(), f"{label} directory does not exist: {directory}")
    missing = [
        frame_name(index)
        for index in range(FRAME_COUNT)
        if not (directory / frame_name(index)).is_file()
    ]
    require(
        not missing,
        f"{label} directory {directory} is missing: {', '.join(missing)}",
    )


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as file:
        for chunk in iter(lambda: file.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def check_dimensions(path: Path) -> None:
    with Image.open(path) as image:
        require(
            image.size == EXPECTED_SIZE,
            f"{path}: expected {EXPECTED_SIZE}, got {image.size}",
        )


def silhouette_bounds(path: Path) -> tuple[int, int, int, int]:
    with Image.open(path) as image:
        require(
            image.size == EXPECTED_SIZE,
            f"{path}: expected {EXPECTED_SIZE}, got {image.size}",
        )
        luminance = image.convert("L").crop(CROP)
    mask = luminance.point(
        [255 if value > LUMINANCE_THRESHOLD else 0 for value in range(256)]
    )
    box = mask.getbbox()
    require(
        box is not None,
        f"{path}: no pixels above luminance {LUMINANCE_THRESHOLD} in {CROP}",
    )
    left, top, right, bottom = box
    return (left + CROP[0], top + CROP[1], right + CROP[0], bottom + CROP[1])


def main() -> None:
    args = parse_args()
    first = args.first.resolve()
    second = args.second.resolve()
    require_captures(first, "first")
    require_captures(second, "second")

    mismatches: list[str] = []
    for index in range(FRAME_COUNT):
        name = frame_name(index)
        first_frame = first / name
        second_frame = second / name
        check_dimensions(first_frame)
        check_dimensions(second_frame)
        if sha256(first_frame) != sha256(second_frame):
            mismatches.append(name)
    require(
        not mismatches,
        f"cold SHA256 mismatch in {len(mismatches)} frame(s): "
        f"{', '.join(mismatches)}",
    )
    print(f"cold SHA256: {FRAME_COUNT}/{FRAME_COUNT} pairs identical")

    reference = silhouette_bounds(first / frame_name(CHECK_FIRST))
    count = 0
    max_drift = 0
    for index in range(CHECK_FIRST, CHECK_LAST + 1):
        bounds = silhouette_bounds(first / frame_name(index))
        drift = max(abs(a - b) for a, b in zip(bounds, reference))
        require(
            drift <= 1,
            f"{frame_name(index)}: silhouette bounds {bounds} drift "
            f"{drift}px from {reference}",
        )
        max_drift = max(max_drift, drift)
        count += 1

    left, top, right, bottom = reference
    print(
        f"silhouette bounds: x={left}..{right - 1} y={top}..{bottom - 1} "
        f"count={count} max_drift={max_drift}px"
    )


if __name__ == "__main__":
    main()
