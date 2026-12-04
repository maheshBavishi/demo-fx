from pathlib import Path

from PIL import Image, ImageOps


FOLDER = Path(__file__).resolve().parent
SOURCE = FOLDER / "source.png"
OUTPUT = FOLDER / "fxlyf-commodities-8k.png"
SIZE = (7680, 4320)


def main() -> None:
    with Image.open(SOURCE) as source:
        icc_profile = source.info.get("icc_profile")

        # The source is already close to 16:9. Fit it without stretching.
        background = ImageOps.fit(source, SIZE, Image.Resampling.LANCZOS)

        # Omit the alpha channel when the entire image is opaque.
        if background.mode == "RGBA" and background.getextrema()[3] == (255, 255):
            background = background.convert("RGB")

        background.save(OUTPUT, format="PNG", icc_profile=icc_profile)

    print(f"Saved {OUTPUT} ({SIZE[0]} x {SIZE[1]})")


if __name__ == "__main__":
    main()
